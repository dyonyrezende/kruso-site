import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";

export type Settings = typeof schema.settings.$inferSelect;

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  await db.insert(schema.settings).values({ id: 1 }).onConflictDoNothing();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  return row;
}

export async function updateSettings(values: Partial<Omit<Settings, "id" | "updatedAt">>) {
  const db = await getDb();
  await getSettings();
  await db
    .update(schema.settings)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(schema.settings.id, 1));
}
