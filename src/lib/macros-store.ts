import { getSupportCollections, isMongoConfigured } from "./mongodb";
import { SEED_STAFF_MACROS } from "./seed-content";
import { serializeMacro } from "./ticket-serializer";
import type { StaffMacroDTO } from "./types";

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportMacrosSeeded: boolean | undefined;
}

export async function listStaffMacros(): Promise<StaffMacroDTO[]> {
  if (!isMongoConfigured()) {
    const iso = new Date().toISOString();
    return SEED_STAFF_MACROS.map((m) => ({
      id: m.slug,
      ...m,
      createdAt: iso,
    }));
  }

  try {
    const { macros } = await getSupportCollections();
    if (!globalThis._sseSupportMacrosSeeded) {
      const count = await macros.estimatedDocumentCount();
      if (count === 0) {
        const now = new Date();
        await macros.bulkWrite(
          SEED_STAFF_MACROS.map((m) => ({
            updateOne: {
              filter: { slug: m.slug },
              update: { $setOnInsert: { ...m, createdAt: now } },
              upsert: true,
            },
          })),
          { ordered: false }
        );
      }
      globalThis._sseSupportMacrosSeeded = true;
    }
    const docs = await macros
      .find({})
      .sort({ category: 1, title: 1 })
      .limit(50)
      .toArray();
    return docs.map(serializeMacro);
  } catch {
    const iso = new Date().toISOString();
    return SEED_STAFF_MACROS.map((m) => ({
      id: m.slug,
      ...m,
      createdAt: iso,
    }));
  }
}
