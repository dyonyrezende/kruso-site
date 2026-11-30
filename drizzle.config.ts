import { defineConfig } from "drizzle-kit";

// Gera as migrações SQL a partir de src/lib/db/schema.ts: npm run db:generate
// Elas são aplicadas automaticamente quando o site (ou o worker) conecta no banco.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
});
