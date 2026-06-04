// Sanity check pós-migration: tabelas existem? RLS ligado?
import path from "node:path";
import { fileURLToPath } from "node:url";

import postgres from "postgres";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(projectRoot, ".env.local") });
dotenv.config({ path: path.join(projectRoot, ".env.local.secrets") });

const ref = process.env.SUPABASE_PROJECT_REF;
const password = process.env.SUPABASE_DB_PASSWORD;

const sql = postgres({
  host: `db.${ref}.supabase.co`,
  port: 5432,
  database: "postgres",
  username: "postgres",
  password,
  ssl: "require",
  max: 1,
  connect_timeout: 15,
  prepare: false,
});

try {
  const tables = await sql`
    select tablename, rowsecurity
    from pg_tables
    where schemaname = 'public'
    order by tablename;
  `;
  console.table(tables);

  const policies = await sql`
    select tablename, policyname, cmd
    from pg_policies
    where schemaname = 'public'
    order by tablename, policyname;
  `;
  console.log(`\nPolicies (${policies.length}):`);
  console.table(policies);

  const fn = await sql`
    select proname from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('minhas_empresas', 'handle_new_auth_user', 'set_updated_at');
  `;
  console.log(`\nFunções:`);
  console.table(fn);
} finally {
  await sql.end({ timeout: 5 });
}
