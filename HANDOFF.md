# Bigu — Handoff / Ponto de Partida

> Leia este arquivo primeiro. Ele resume tudo que já foi decidido e feito, para continuar o trabalho sem perder contexto.

## O que é
**Bigu** — Plataforma Nacional de Giro de Estoque da Moda. Transforma estoque parado de atacadistas em caixa e oportunidade de compra para varejistas. ERP grátis como âncora de retenção; inteligência de giro proprietária; fintech (futuro, via parceiro regulado).

Tagline: *"Estoque parado vira caixa. Oportunidade vira giro."*

## Stack decidida
- **Supabase** (Postgres + Auth + Storage + RLS multi-tenant) — projeto `ulevoabitxamnyjgypkh`, região `sa-east-1`.
- **Next.js 16** (App Router, TS, Tailwind v4, src/) servido como **PWA** (app nativo adiado).
- shadcn/ui (components copy-paste) + tema **Neon Reef**.
- Pagamentos: gateway BR com split (Pagar.me/Mercado Pago) — Fase 3.
- Frete: Melhor Envio/Frenet — Fase 6.
- Hospedagem: Vercel (web) + Supabase (dados).

## Brand — Neon Reef (ver pasta `brand/`)
- Logo: "Giro Ring" (anel teal + seta + ponto magenta). Componente em `src/components/brand/Logo.tsx`.
- Paleta: Teal `#00E0C7` (primária) · Magenta `#FF2D78` (acento) · Violet `#7C5CFF` (apoio) · Ink `#0B1020` (base) · Cloud `#EAEDF5` (texto).
- Fontes: Bricolage Grotesque (títulos) · Instrument Sans (UI) · DM Mono (dados/números) — carregadas via `next/font`.
- Doc de arquitetura completo + schema: `brand/ARQUITETURA_BIGU.md`.

## Acessos / Segredos
- **`.env.local`** — chaves Supabase + GITHUB_TOKEN + NEXT_PUBLIC_SITE_URL (já no `.gitignore`).
- **`.env.local.secrets`** — DB password, senhas (já no `.gitignore`).
- ⚠️ **Rotacionar após o setup**: anon/service_role do Supabase, senha do GitHub e DB password foram expostos no chat.

## Status atual (autônomo)

- [x] Brand kit v1.0 (Neon Reef) em `brand/`
- [x] Doc de arquitetura + schema em `brand/ARQUITETURA_BIGU.md`
- [x] Projeto Next.js criado (App Router, TS, Tailwind v4, src/)
- [x] **Tema Neon Reef aplicado** em `globals.css` + `layout.tsx` (fontes Bricolage/Instrument/DM Mono via next/font)
- [x] **Components UI base** em `src/components/ui/` (button, input, label, card) — padrão shadcn copy-paste
- [x] **Logo** em `src/components/brand/Logo.tsx`
- [x] **Supabase clients** em `src/lib/supabase/{client,server,middleware}.ts`
- [x] **Middleware Next** em `src/middleware.ts` (refresca sessão + redireciona `/app` para `/login` se anônimo)
- [x] **Migration inicial aplicada** em `supabase/migrations/20260604000001_init_identity.sql`:
  - Tabelas: `usuarios`, `empresas`, `membros`, `enderecos`
  - Enums + triggers `updated_at`
  - RLS habilitado + 12 policies multi-tenant
  - Função `minhas_empresas()` SECURITY DEFINER (evita recursão em RLS)
  - Trigger `on_auth_user_created` em `auth.users` cria `public.usuarios` no signup
- [x] **Script de migração** `scripts/db-migrate.mjs` (idempotente, tabela `_bigu_migrations`)
- [x] **Script de verificação** `scripts/db-check.mjs`
- [x] **Landing** em `/` (hero + featurecards fornecedor/comprador + Índice de Liquidez + steps + CTAs)
- [x] **Signup** `/signup` + Server Action (signup com confirmação por email)
- [x] **Login** `/login` + Server Action
- [x] **Callback** `/auth/callback` (exchange code for session)
- [x] **Onboarding** `/onboarding` (cadastro de empresa + cria membro `owner`)
- [x] **Dashboard placeholder** `/app` com layout + sidebar
- [x] **Build verde** (`next build` sem erros TS)
- [x] **git init + commit** (branch `main`, user `bigugiro <hdlmachado@hotmail.com>`)
- [ ] **Repo `bigugiro/bigu` no GitHub** — token fine-grained não tem `Administration: write`. Ver "Próximos passos imediatos" abaixo.
- [ ] **Verificar fluxo end-to-end** num browser (signup → confirmar email → onboarding → /app)
- [ ] **Tipos Supabase**: rodar `npx supabase gen types typescript --project-id ulevoabitxamnyjgypkh` para typar os clients (hoje estão sem genérico)
- [ ] **Email templates Supabase** apontando para `/auth/callback?next=/onboarding`
- [ ] **Configurar Site URL no Supabase** dashboard (Auth → URL Configuration) para o domínio de produção
- [ ] **Vercel deploy** (conectar repo após existir)

## Próximos passos imediatos

### 1) Criar o repo `bigugiro/bigu` no GitHub (manual, ~10 s)

O token fine-grained atual **não pode criar repos** (faltam permissões de Administration). Duas opções:

**Opção A — Web (mais rápido):**
1. Abrir: <https://github.com/new?owner=bigugiro&name=bigu&visibility=private>
2. Confirmar: owner=`bigugiro`, name=`bigu`, **Private**, **SEM** README/gitignore/license
3. Clicar **Create repository**

**Opção B — Atualizar permissões do token:**
- Em GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → editar o token → Account permissions → **Administration: Read and write**.

### 2) Subir o código (já está tudo commitado local)

Rodar no diretório do projeto:

```powershell
git remote add origin https://bigugiro:$env:GITHUB_TOKEN@github.com/bigugiro/bigu.git
git push -u origin main
```

(O token usado para push só precisa de `Contents: write` no repo, que ele já tem por padrão em fine-grained.)

Ou rode o helper:
```powershell
./scripts/git-push.ps1
```

### 3) Smoke test do fluxo de auth

1. `npm run dev`
2. Em http://localhost:3000 → clicar "Começar grátis"
3. Criar conta → verificar email de confirmação chega (Supabase Auth → Logs se não chegar; em dev o email do Supabase é rate-limited e pode demorar)
4. Após clicar no link, deveria cair em `/onboarding`
5. Preencher empresa → deveria cair em `/app`
6. Conferir no SQL Editor do Supabase: `select * from public.usuarios; select * from public.empresas; select * from public.membros;`

### 4) Roadmap fase 2 (próxima sessão)

- Catálogo & estoque (3.2 do doc): produtos/grades/estoque + RLS
- Anúncios (3.3): tipos avulsa/kit/lote/combo + busca
- Telas em `/app/estoque` e `/app/anuncios`
- Storage Supabase para `produto_midias`

## Roadmap (por risco/valor)
0. ✅ Landing validação
1. ✅ Auth + cadastro empresa + RLS multi-tenant
2. **Catálogo + anúncios + busca**  ← próximo
3. Carrinho + pedido + PIX/split
4. Módulo Encalhe + Índice de Liquidez (diferencial proprietário)
5. ERP base (estoque/financeiro)
6. Combos multi-fornecedor + frete consolidado
7. PWA push + IA recomendação
8+. Fintech via parceiro

## Estrutura de arquivos
```
src/
  app/
    page.tsx                  # landing
    layout.tsx                # root layout (fontes + theme)
    globals.css               # Neon Reef tokens
    login/                    # /login
    signup/                   # /signup
    auth/callback/route.ts    # exchange code for session
    onboarding/               # /onboarding (cadastro empresa)
    app/                      # /app (área autenticada — layout com sidebar)
    actions/
      auth.ts                 # signup/login/logout server actions
      empresa.ts              # criar empresa server action
  components/
    brand/Logo.tsx
    ui/{button,input,label,card}.tsx
  lib/
    supabase/{client,server,middleware,types}.ts
    utils.ts                  # cn()
  middleware.ts               # Next middleware (delega para supabase/middleware)
supabase/
  migrations/20260604000001_init_identity.sql
scripts/
  db-migrate.mjs              # node scripts/db-migrate.mjs
  db-check.mjs                # node scripts/db-check.mjs
brand/
  ARQUITETURA_BIGU.md         # schema completo + roadmap
  bigu_brandkit.png
  ...
```

## Plano completo
`C:\Users\isaia\.claude\plans\splendid-pondering-widget.md`
