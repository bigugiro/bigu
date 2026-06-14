# Bigu

> Plataforma Nacional de Giro de Estoque da Moda.
> *Estoque parado vira caixa. Oportunidade vira giro.*

Marketplace + ERP gratuito + inteligência de giro proprietária para o atacado de moda no Brasil.

📄 Contexto, decisões e próximos passos: [`HANDOFF.md`](./HANDOFF.md)
🏛️ Arquitetura e schema completo: [`brand/ARQUITETURA_BIGU.md`](./brand/ARQUITETURA_BIGU.md)

## Stack

- **Next.js 16** (App Router · TypeScript · Tailwind v4) servido como **PWA**
- **Supabase** (Postgres + Auth + Storage + RLS multi-tenant) — região `sa-east-1`
- Tema **Neon Reef** (Bricolage Grotesque · Instrument Sans · DM Mono)
- Components copy-paste padrão shadcn/ui em `src/components/ui/`

## Quick start

```powershell
# 1. Dependências
npm install

# 2. Configurar variáveis (criar manualmente — NÃO commitadas)
#    .env.local              -> NEXT_PUBLIC_SUPABASE_URL, ANON_KEY, SERVICE_ROLE_KEY, GITHUB_TOKEN, NEXT_PUBLIC_SITE_URL
#    .env.local.secrets      -> SUPABASE_PROJECT_REF, SUPABASE_DB_PASSWORD

# 3. Aplicar migrations no Supabase
node scripts/db-migrate.mjs

# 4. (Opcional) checar schema/RLS
node scripts/db-check.mjs

# 5. Rodar dev
npm run dev
# -> http://localhost:3000
```

## Estrutura

```
src/app/                # rotas Next App Router (landing, auth, /app)
src/app/actions/        # Server Actions (auth, empresa)
src/components/ui/      # button, input, label, card (shadcn-style)
src/components/brand/   # Logo, etc.
src/lib/supabase/       # client/server/middleware
src/proxy.ts            # refresca sessão + guarda /app
supabase/migrations/    # SQL versionado
scripts/                # db-migrate, db-check, git-push
brand/                  # arte do brand kit + doc de arquitetura
```

## Scripts úteis

| Comando | O que faz |
|---|---|
| `npm run dev` | Dev server (turbopack) |
| `npm run build` | Build de produção |
| `npm run lint` | ESLint |
| `node scripts/db-migrate.mjs` | Aplica migrations idempotentemente |
| `node scripts/db-check.mjs` | Lista tabelas, RLS e policies |
| `./scripts/git-push.ps1` | Push inicial usando GITHUB_TOKEN do `.env.local` |

## Roadmap (resumido)

0. ✅ Landing validação
1. ✅ Auth + cadastro empresa + RLS multi-tenant
2. ⏭️ Catálogo + anúncios + busca
3. Carrinho + pedido + PIX/split
4. Módulo Encalhe + Índice de Liquidez
5. ERP base (estoque/financeiro)
6. Combos multi-fornecedor + frete consolidado
7. PWA push + IA recomendação
8+. Fintech via parceiro

## Licença

Proprietário. © Bigu.
