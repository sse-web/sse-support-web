import { MongoClient, type Db, type Document } from "mongodb";
import { attachDatabasePool } from "@vercel/functions";

const dbName = (process.env.MONGODB_DB_NAME || "sse_support").trim();

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportMongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var _sseSupportMongoPromise: Promise<MongoClient> | undefined;
  // eslint-disable-next-line no-var
  var _sseSupportIndexesStarted: boolean | undefined;
}

function getNormalizedMongoUri(): string | null {
  const raw = (process.env.MONGODB_URI || "")
    .trim()
    .replace(/^MONGODB_URI=/i, "")
    .replace(/^["']|["']$/g, "")
    .trim();

  if (!raw || !/^mongodb(\+srv)?:\/\//i.test(raw)) {
    return null;
  }
  return raw;
}

export function isMongoConfigured(): boolean {
  return Boolean(getNormalizedMongoUri());
}

function getOrCreateClient(): MongoClient {
  if (!globalThis._sseSupportMongoClient) {
    const uri = getNormalizedMongoUri();
    if (!uri) {
      throw new Error(
        'MONGODB_URI is not configured or does not start with "mongodb://" or "mongodb+srv://".'
      );
    }
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 15_000,
      serverSelectionTimeoutMS: 12_000,
      connectTimeoutMS: 10_000,
      socketTimeoutMS: 25_000,
      appName: "SSE-Support-Web-v2",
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

function ensureIndexesBackground(db: Db): void {
  if (globalThis._sseSupportIndexesStarted) return;
  globalThis._sseSupportIndexesStarted = true;
  void Promise.all([
    db.collection("support_tickets").createIndex({ ticketCode: 1 }, { unique: true }).catch(() => {}),
    db.collection("support_tickets").createIndex({ "reporter.userId": 1, updatedAt: -1 }).catch(() => {}),
    db.collection("support_tickets").createIndex({ appSlug: 1, status: 1, updatedAt: -1 }).catch(() => {}),
    db.collection("support_tickets").createIndex({ isPublic: 1, type: 1, status: 1, updatedAt: -1 }).catch(() => {}),
    db.collection("support_messages").createIndex({ ticketCode: 1, createdAt: 1 }).catch(() => {}),
    db.collection("support_kb_articles").createIndex({ slug: 1 }, { unique: true }).catch(() => {}),
    db.collection("support_kb_articles").createIndex({ appSlug: 1, featured: -1 }).catch(() => {}),
    db.collection("support_incidents").createIndex({ status: 1, updatedAt: -1 }).catch(() => {}),
    db.collection("support_macros").createIndex({ slug: 1 }, { unique: true }).catch(() => {}),
  ]);
}

export async function getSupportCollections() {
  const db = await getDb();
  ensureIndexesBackground(db);
  return {
    db,
    tickets: db.collection<Document>("support_tickets"),
    messages: db.collection<Document>("support_messages"),
    counters: db.collection<Document>("support_counters"),
    kbArticles: db.collection<Document>("support_kb_articles"),
    incidents: db.collection<Document>("support_incidents"),
    macros: db.collection<Document>("support_macros"),
  };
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
