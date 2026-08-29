import "dotenv/config";
import { neon } from "@neondatabase/serverless";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  const sql = neon(process.env.DATABASE_URL);
  // drizzle-kit push handles schema sync; this helper verifies connection and lists tables
  const tables = await sql`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='public' AND table_type='BASE TABLE'
    ORDER BY table_name
  `;
  console.log("Tables:", tables);

  const indexes = await sql`
    SELECT indexname, tablename FROM pg_indexes WHERE schemaname='public' ORDER BY tablename, indexname
  `;
  console.log("Indexes:", indexes);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
