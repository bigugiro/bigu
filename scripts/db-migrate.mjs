// ────────────────────────────────────────────────────────────
// scripts/db-migrate.mjs
// Aplica migrations em supabase/migrations/*.sql de forma idempotente.
// Cria tabela _bigu_migrations para registrar o que já rodou.
//
// Lê credenciais de:
//   .env.local         (SUPABASE_PROJECT_REF, se quiser separar)
//   .env.local.secrets (SUPABASE_DB_PASSWORD)
//
// Uso: node scripts/db-migrate.mjs
// ────────────────────────────────────────────────────────────

import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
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

if (!ref || !password) {
  console.error(
    "❌  Faltando SUPABASE_PROJECT_REF e/ou SUPABASE_DB_PASSWORD em .env.local.secrets",
  );
  process.exit(1);
}

// Conexão direta (não pooler) — DDL multi-statement em sessão única.
// Fallbacks de host: direct → pooler aws-1 → pooler aws-0
const candidates = [
  { host: `db.${ref}.supabase.co`, port: 5432, username: "postgres" },
  { host: `aws-1-sa-east-1.pooler.supabase.com`, port: 5432, username: `postgres.${ref}` },
  { host: `aws-0-sa-east-1.pooler.supabase.com`, port: 5432, username: `postgres.${ref}` },
];

let sql;
let lastErr;
for (const c of candidates) {
  try {
    const candidate = postgres({
      host: c.host,
      port: c.port,
      database: "postgres",
      username: c.username,
      password,
      ssl: "require",
      max: 1,
      connect_timeout: 15,
      idle_timeout: 5,
      prepare: false,
    });
    await candidate`select 1`;
    console.log(`✓   conectado em ${c.host} (${c.username})`);
    sql = candidate;
    break;
  } catch (err) {
    console.log(`✗   falhou em ${c.host}: ${err.message ?? err.code}`);
    lastErr = err;
  }
}
if (!sql) {
  console.error("❌  Nenhum host de conexão funcionou");
  throw lastErr;
}

async function ensureMigrationsTable() {
  await sql`
    create table if not exists public._bigu_migrations (
      filename text primary key,
      checksum text not null,
      applied_at timestamptz not null default now()
    );
  `;
}

function sha256(s) {
  return createHash("sha256").update(s).digest("hex");
}

async function run() {
  const migrationsDir = path.join(projectRoot, "supabase", "migrations");
  const files = (await readdir(migrationsDir))
    .filter((f) => f.endsWith(".sql"))
    .sort();

  if (files.length === 0) {
    console.log("Nenhuma migration em supabase/migrations/");
    return;
  }

  await ensureMigrationsTable();
  const already = new Map(
    (await sql`select filename, checksum from public._bigu_migrations`).map((r) => [
      r.filename,
      r.checksum,
    ]),
  );

  for (const file of files) {
    const full = path.join(migrationsDir, file);
    const body = await readFile(full, "utf8");
    const checksum = sha256(body);

    if (already.has(file)) {
      if (already.get(file) !== checksum) {
        console.warn(
          `⚠️   ${file} já foi aplicada mas o conteúdo mudou. Pulando — crie uma nova migration.`,
        );
      } else {
        console.log(`✓   ${file} (já aplicada)`);
      }
      continue;
    }

    process.stdout.write(`→   Aplicando ${file} ... `);
    try {
      await sql.unsafe(body);
      await sql`
        insert into public._bigu_migrations (filename, checksum)
        values (${file}, ${checksum});
      `;
      console.log("ok");
    } catch (err) {
      console.log("FALHOU");
      console.error(err);
      process.exit(1);
    }
  }

  console.log("\n✅  Migrations OK");
}

try {
  await run();
} finally {
  await sql.end({ timeout: 5 });
}
