import { MongoClient, type Db, type Document } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

const dbName = (process.env.MONGODB_DB_NAME || "sse_support").trim();

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportMongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var _sseSupportMongoPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _sseSupportIndexesReady: Promise<void> | undefined;
}

function getNormalizedMongoUri(): string {
  const raw = (process.env.MONGODB_URI || "")
    .trim()
    .replace(/^MONGODB_URI=/i, "")
    .replace(/^["']|["']$/g, "")
    .trim();

  if (!raw) {
    throw new Error("MONGODB_URI is not configured in environment variables.");
  }
  if (!/^mongodb(\+srv)?:\/\//i.test(raw)) {
    throw new Error(
      'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".'
    );
  }
  return raw;
}

function getOrCreateClient(): MongoClient {
  if (!globalThis._sseSupportMongoClient) {
    const client = new MongoClient(getNormalizedMongoUri(), {
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 60_000,
      serverSelectionTimeoutMS: 15_000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 30_000,
      appName: "SSE-Support-Web",
    });
    attachDatabasePool(client);
    globalThis._sseSupportMongoClient = client;
  }
  return globalThis._sseSupportMongoClient;
}

export async function getMongoClient(): Promise<MongoClient> {
  const client = getOrCreateClient();
  if (!globalThis._sseSupportMongoPromise) {
    globalThis._sseSupportMongoPromise = client.connect().catch((err) => {
      globalThis._sseSupportMongoPromise = undefined;
      throw err;
    });
  }
  return globalThis._sseSupportMongoPromise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}

export async function getSupportCollections() {
  const db = await getDb();
  const tickets = db.collection<Document>("support_tickets");
  const messages = db.collection<Document>("support_messages");
  const counters = db.collection<Document>("support_counters");

  if (!globalThis._sseSupportIndexesReady) {
    globalThis._sseSupportIndexesReady = Promise.all([
      tickets.createIndex({ ticketCode: 1 }, { unique: true }),
      tickets.createIndex({ "reporter.userId": 1, updatedAt: -1 }),
      tickets.createIndex({ appSlug: 1, status: 1, updatedAt: -1 }),
      tickets.createIndex({ isPublic: 1, type: 1, status: 1, updatedAt: -1 }),
      messages.createIndex({ ticketCode: 1, createdAt: 1 }),
    ])
      .then(() => undefined)
      .catch(() => undefined);
  }
  await globalThis._sseSupportIndexesReady;

  return { db, tickets, messages, counters };
}

export async function allocateTicketCode(): Promise<string> {
  const { counters } = await getSupportCollections();
  const res = await counters.findOneAndUpdate(
    { _id: "ticket_seq" as unknown as never },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  );
  const seq = Number(res?.seq || 1) + 1000;
  return `SSE-${seq}`;
}
