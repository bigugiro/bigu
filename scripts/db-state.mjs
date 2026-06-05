import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(root, ".env.local") });
dotenv.config({ path: path.join(root, ".env.local.secrets") });

const ref = process.env.SUPABASE_PROJECT_REF;
const sql = postgres({
  host: `db.${ref}.supabase.co`,
  port: 5432,
  database: "postgres",
  username: "postgres",
  password: process.env.SUPABASE_DB_PASSWORD,
  ssl: "require",
  max: 1,
  prepare: false,
});

try {
  console.log("== usuarios ==");
  console.table(
    await sql`select nome, email, created_at from public.usuarios order by created_at desc limit 5`,
  );
  console.log("== empresas ==");
  console.table(
    await sql`select razao_social, tipo, status, created_at from public.empresas order by created_at desc limit 5`,
  );
  console.log("== membros ==");
  console.table(
    await sql`select empresa_id, usuario_id, papel, status from public.membros order by created_at desc limit 5`,
  );
} finally {
  await sql.end({ timeout: 5 });
}
