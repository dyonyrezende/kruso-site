import fs from "node:fs/promises";
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;
export { schema };

// Uma única conexão por processo. Fica em globalThis porque, em desenvolvimento, o Next carrega
// os módulos mais de uma vez (e o PGlite não aceita duas instâncias na mesma pasta).
const g = globalThis as unknown as { __ckDb?: Promise<DB> };

/**
 * Banco de dados:
 *  - com DATABASE_URL: Postgres (produção);
 *  - sem DATABASE_URL: PGlite, um Postgres embutido que grava em .data/pglite (desenvolvimento).
 * As migrações (pasta drizzle/) rodam sozinhas na primeira conexão.
 */
export function getDb(): Promise<DB> {
  g.__ckDb ??= connect().catch((err) => {
    g.__ckDb = undefined;
    throw err;
  });
  return g.__ckDb;
}

async function connect(): Promise<DB> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");

  if (process.env.DATABASE_URL) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const db = drizzle(new Pool({ connectionString: process.env.DATABASE_URL }), { schema });
    await migrate(db, { migrationsFolder });
    return db;
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  await fs.mkdir(dataDir, { recursive: true });
  const db = drizzle(new PGlite(dataDir), { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as DB;
}
