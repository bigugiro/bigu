// Sonda: confere se a view anuncios_publicos é legível e o que retorna.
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
  console.log("== colunas da view anuncios_publicos ==");
  console.table(
    await sql`
      select column_name, data_type
      from information_schema.columns
      where table_schema = 'public' and table_name = 'anuncios_publicos'
      order by ordinal_position
    `,
  );
  console.log("== conteúdo atual ==");
  console.table(await sql`select * from public.anuncios_publicos limit 10`);
  console.log("== anuncios por status ==");
  console.table(
    await sql`select status, count(*) from public.anuncios group by status`,
  );
} finally {
  await sql.end({ timeout: 5 });
}
