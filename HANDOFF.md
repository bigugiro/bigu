# Bigu — Handoff / Ponto de Partida

> Leia este arquivo primeiro. Ele resume tudo que já foi decidido e feito, para continuar o trabalho sem perder contexto.

## O que é
**Bigu** — Plataforma Nacional de Giro de Estoque da Moda. Transforma estoque parado de atacadistas em caixa e oportunidade de compra para varejistas. ERP grátis como âncora de retenção; inteligência de giro proprietária; fintech (futuro, via parceiro regulado).

Tagline: *"Estoque parado vira caixa. Oportunidade vira giro."*

## Stack
- **Supabase** (Postgres + Auth + Storage + RLS multi-tenant) — projeto `ulevoabitxamnyjgypkh`, região `sa-east-1`
- **Next.js 16** (App Router, TS, Tailwind v4, src/) servido como **PWA**
- shadcn/ui (components copy-paste em `src/components/ui/`) + tema **Neon Reef**
- Fontes via `next/font`: Bricolage Grotesque · Instrument Sans · DM Mono
- Vercel (web) + Supabase (dados); pagamentos BR + frete são Fase 3+

## Brand — Neon Reef
- Logo "Giro Ring" em `src/components/brand/Logo.tsx`
- Paleta: Teal `#00E0C7` · Magenta `#FF2D78` · Violet `#7C5CFF` · Ink `#0B1020` · Cloud `#EAEDF5`
- Doc completo: `brand/ARQUITETURA_BIGU.md`

## Acessos / Segredos
- **`.env.local`** — chaves Supabase + GITHUB_TOKEN + NEXT_PUBLIC_SITE_URL (já no `.gitignore`)
- **`.env.local.secrets`** — DB password, senhas (já no `.gitignore`)
- ⚠️ **Rotacionar após o setup**: anon/service_role Supabase, senha GitHub e DB password — foram expostos no chat.

---

## Status (entregue na sessão autônoma)

### ✅ Fase 0 — Landing de validação
- `/` com hero, dual-audience (fornecedor/comprador), Índice de Liquidez (com mock de scores), passos, CTA final, footer

### ✅ Fase 1 — Auth + cadastro empresa + RLS
- Migration `20260604000001_init_identity.sql`:
  - Tabelas: `usuarios`, `empresas`, `membros`, `enderecos`
  - 12 RLS policies multi-tenant
  - Função `minhas_empresas()` SECURITY DEFINER (evita recursão RLS)
  - Trigger `on_auth_user_created` em `auth.users` cria `public.usuarios` no signup
- Fluxo: `/signup` → email de confirmação → `/auth/callback` → `/onboarding` → `/app`
- `/login` + middleware Next protege `/app/*` e `/onboarding`
- `/app` layout com sidebar (Estoque, Anúncios, Liquidez, Financeiro, Config, Sair)

### ✅ Catálogo público `/catalogo`
- `/catalogo` — vitrine pública (sem login) lendo a view `anuncios_publicos`; filtros por busca (título), UF e motivo; cards com preço/desconto/fornecedor
- `/catalogo/[id]` — página de detalhe do anúncio com CTA "criar conta para comprar"
- Links na landing (nav "Catálogo" + botão "Ver catálogo de ofertas")
- Helpers em `src/lib/format.ts` (fmtBRL, labels de motivo/tipo)

### ✅ Polimento pós-roadmap — ícones, cron, Vercel
- **Ícones PWA**: `scripts/gen-icons.mjs` gera 5 PNGs (192/512/180/32/16) do Giro Ring via sharp; arquivos commitados em `/public`; `metadata.icons` configurado no root layout
- **pg_cron de liquidez** (migration `20260605000007_cron_liquidez.sql`):
  - Função `recalcular_liquidez_todas_empresas()` (sem auth.uid, itera tudo)
  - Função `notificar_encalhe()` cria notif uma vez por semana por produto
  - Schedule `bigu_recalc_liquidez` rodando 06:30 UTC (≈03:30 BRT) — extension `pg_cron` habilitada
- **vercel.json**: framework nextjs, região `gru1` (São Paulo), headers de cache para manifest/ícones
- `npm run build` 100% verde: 23 rotas (todas dinâmicas)

### ✅ Fase 8 — Carteira Bigu (stub fintech)
- Migration `20260605000006_carteira.sql`:
  - Enums `carteira_tipo`/`carteira_categoria`/`carteira_status`
  - Tabela `carteiras` (saldo + chave PIX) e `transacoes_carteira` (histórico) com RLS
  - **Trigger `creditar_venda_na_carteira`** em `lancamentos.status='pago' origem='pedido'` credita a empresa fornecedora
  - RPC `solicitar_saque(valor, descricao)` debita reservando saldo + cria despesa prevista no financeiro; `cancelar_saque(id)` devolve saldo
  - Integração com BaaS real (Dock/Swap/Pier) fica para sequência fora deste código
- Telas:
  - `/app/carteira` — saldo gigante, card de chave PIX, form de saque com validação client, extrato com badges
  - Componentes `ChavePixForm` e `SacarForm` (client)
  - Sidebar: novo item Carteira em "Gestão"

### ✅ Fase 7 — PWA + notificações + recomendações
- Migration `20260605000005_notifs_recs.sql`:
  - Enum `notif_tipo`, tabela `notificacoes` com RLS de leitura/update
  - **Trigger `notifs_do_pedido`** em `pedidos.status` cria notif para comprador e fornecedores em pago/enviado/entregue
  - RPC `marcar_notificacoes_lidas()` e `recomendacoes_para_empresa()` (ranqueia anúncios por score de liquidez do fornecedor)
- PWA:
  - `public/manifest.webmanifest` (start_url=/app, standalone, tema Ink)
  - `metadata.manifest` + `appleWebApp` + `viewport.themeColor` no root layout
  - Ícones PNG 192/512 ainda pendentes em `/public/icon-192.png` e `/public/icon-512.png`
- Telas:
  - `/app/notificacoes` com lista + marcar todas/uma como lida
  - Sidebar: novo item Notificações com badge de não lidas, contador via NavItem
  - Dashboard: faixa "Recomendados para você" usando a RPC
- Server Actions: `marcarTodasLidasAction`, `marcarLidaAction`

### ✅ Fase 6 — Combos multi-fornecedor
- Migration `20260605000004_combos.sql`:
  - Enum `combo_status`, tabelas `combos` e `combo_itens` com RLS dupla (dono CRUD + select público dos ativos)
  - View `combos_publicos` com `qtd_itens`/`qtd_fornecedores`/`preco_total`/`preco_com_desconto`
  - RPCs `publicar_combo` (exige ≥2 itens), `pausar_combo`, `adicionar_combo_ao_carrinho` (expande nos componentes aplicando o desconto do combo)
- Telas:
  - `/app/combos` lista, `/app/combos/novo` com seletor multi-anúncio (meus + outros fornecedores) e cálculo de preço final live, `/app/combos/[id]` detalhe com publicar/pausar
  - `/app/mercado` ganhou faixa "Combos multi-fornecedor" no topo com botão Adicionar combo
  - Sidebar: novo item Combos em "Vender"
- Server Actions: `criarCombo`, `publicarCombo`, `pausarCombo`, `adicionarComboAoCarrinho`
- Frete consolidado por fornecedor fica como follow-up (Fase 6.x)

### ✅ Fase 5 — Financeiro (ERP base)
- Migration `20260605000003_financeiro.sql`:
  - Enums `lancamento_tipo`/`lancamento_status`/`lancamento_origem`, tabela `lancamentos`
  - RLS por empresa (insert/update livres; delete só `origem='manual'`)
  - **Trigger `lancamentos_do_pedido`** em `pedidos.status` (after update): pago→cria receita prevista por fornecedor; entregue→baixa para pago; cancelado→cancela previstas
- Telas:
  - `/app/financeiro` — totalizadores (a receber/recebido/a pagar/pago), saldos realizado/previsto, navegação por mês, lista com inline "Marcar pago" e remoção de manuais
  - Form `NovoLancamentoForm` (receita/despesa, previsto/pago, competência)
- Server Actions: `criarLancamentoAction`, `pagarLancamentoAction`, `removerLancamentoAction`

### ✅ Fase 4 — Encalhe + Índice de Liquidez
- Migration `20260605000002_indice_liquidez.sql`:
  - Enum `liquidez_zona` (saudavel/atencao/encalhe), tabela `indice_liquidez` (PK produto_id), RLS por empresa
  - **RPC `recalcular_liquidez_empresa()`** SECURITY DEFINER: calcula score 0-100 por produto combinando saldo total, dias sem movimento e saídas dos últimos 30 dias
  - View `produtos_com_liquidez` (left join produto + indice) para o ranking
- Telas:
  - `/app/liquidez` — cards por zona, ranking pior-primeiro com ScoreBar visual e botão "Recalcular agora"
  - `/app` dashboard: novo StatCard "Em encalhe" (4 colunas agora)
- Server Action: `recalcularLiquidezAction`

### ✅ Fase 3 — Comercial (carrinho, pedidos, transições)
- Migration `20260604000006_init_pedidos.sql`:
  - Tabelas: `carrinhos`, `carrinho_itens`, `pedidos` (com sequence `BG-000001`), `pedido_itens`
  - 5 RLS policies (comprador vê seus carrinhos/pedidos; fornecedor vê pedidos onde tem itens)
  - **RPC `finalizar_pedido(p_carrinho_id, p_forma_pagamento)`** SECURITY DEFINER: cria pedido + copia itens resolvendo fornecedor pelo `anuncios.empresa_id` (split de marketplace)
- Migration `20260605000001_pedido_transicoes.sql`:
  - Helpers `eh_comprador_do_pedido()`, `eh_fornecedor_do_pedido()`
  - RPCs `simular_pagamento_pedido`, `marcar_em_separacao`, `marcar_enviado`, `marcar_entregue`, `cancelar_pedido` — cada uma valida papel + status atual via `for update`
- Telas:
  - `/app/mercado` — vitrine de anúncios de outros fornecedores com AddToCart inline
  - `/app/carrinho` — revisão de itens, remoção, finalização
  - `/app/pedidos` — lista de pedidos (comprador OU fornecedor pela RLS)
  - `/app/pedidos/[id]` — detalhe com split por fornecedor, badges Comprador/Fornecedor, e ações contextuais (Simular PIX, Em separação, Enviado, Confirmar recebimento, Cancelar)
- Server Actions: `adicionar/atualizar/removerItem`, `finalizarPedido`, `simular/marcar*/cancelar`

### ✅ Fase 2 — Catálogo + estoque + anúncios
- Migration `20260604000002_init_catalog.sql`:
  - Tabelas: `categorias` (com seed top-level), `colecoes`, `produtos`, `produto_midias`, `grades`, `estoque`, `estoque_mov`, `inventarios`, `inventario_itens`
  - 18 RLS policies + helper `eh_admin_empresa()`
- Migration `20260604000003_init_anuncios.sql`:
  - Tabelas: `anuncios`, `anuncio_grades`, `favoritos`
  - 8 RLS policies (dono lê próprio; ativos visíveis a autenticados)
  - **View `anuncios_publicos`** (catálogo público — grant a anon/authenticated)
- Telas:
  - `/app/estoque` — listagem de produtos com empty state
  - `/app/estoque/novo` — cadastrar produto (SKU, título, descrição, gênero, custo, tabela)
  - `/app/estoque/[id]` — detalhe + tabela de grades/saldos + form para adicionar grade (saldo inicial gera movimento de entrada)
  - `/app/anuncios` — listagem com ações inline Publicar/Pausar
  - `/app/anuncios/novo` — cria a partir de um produto existente
- Server Actions: `criarProdutoAction`, `criarGradeAction`, `criarAnuncioAction`, `publicarAnuncioAction`, `pausarAnuncioAction`

### Infra/DX
- `scripts/db-migrate.mjs` — runner idempotente (tabela `_bigu_migrations` registra checksum)
- `scripts/db-check.mjs` — lista tabelas/RLS/policies
- `scripts/git-push.ps1` — empurra usando `GITHUB_TOKEN` do `.env.local` e remove o token do remote depois
- Build `next build` 100% verde (13 rotas: 9 dinâmicas + 2 estáticas)
- Smoke test `curl` ok: `/` 200 (62KB), `/login` 200, `/signup` 200, `/app` 307→`/login?next=/app`

---

## ⚠️ Bloqueador único restante: criar o repo no GitHub

O fine-grained PAT atual não tem `Administration: write` → API recusa criação. Tudo está commitado local (3 commits na branch `main`) com `origin` configurado.

### Opção A — Web (10s)
1. Abrir <https://github.com/new?owner=bigugiro&name=bigu&visibility=private>
2. Confirmar: **owner=bigugiro · name=bigu · Private · SEM** README/gitignore/license
3. Clicar **Create**

### Opção B — Atualizar permissões do token
GitHub → Settings → Developer settings → Personal access tokens → Fine-grained → editar token → Account permissions → **Administration: Read and write**.

### Depois (1 comando)
```powershell
./scripts/git-push.ps1
```
(O script adiciona o token apenas para o push e limpa do remote ao terminar.)

---

## Próximos passos sugeridos (próxima sessão)

### Validar end-to-end
1. `npm run dev` → http://localhost:3000
2. Clicar "Começar grátis" → criar conta → confirmar pelo link de email
3. Cadastrar empresa em `/onboarding` → cair em `/app`
4. Em `/app/estoque/novo` cadastrar 1 produto
5. Em `/app/estoque/[id]` adicionar 1-2 grades com saldo
6. Em `/app/anuncios/novo` criar 1 anúncio → publicar
7. Verificar no SQL Editor: `select * from public.anuncios_publicos;` (deve aparecer o anúncio ativo)
8. Logar com outro usuário e tentar ver os dados do primeiro — RLS deve esconder.

### Configurações Supabase pendentes
- **Auth → URL Configuration**: setar Site URL = `http://localhost:3000` (dev) e adicionar URL de produção (Vercel) à redirect allow list
- **Auth → Email templates**: garantir que o link de confirmação usa `{{ .RedirectTo }}` (default já faz)
- Em produção: configurar SMTP próprio (Supabase tem rate limit de 4 emails/h no plano free)
- **Gerar tipos TS** (quando schema estabilizar):
  ```powershell
  npx supabase gen types typescript --project-id ulevoabitxamnyjgypkh > src/lib/supabase/types.ts
  ```
  E voltar a passar `<Database>` para os clients em `src/lib/supabase/{client,server,middleware}.ts`.

### Fase 3.x — restante (próximo da fila)
- **Gateway PIX real** (Pagar.me ou Mercado Pago) substituindo `simular_pagamento_pedido`
- **Webhook Edge Function** para confirmação automática + split por fornecedor
- **Baixa de estoque** no `finalizar_pedido` (precisa de seleção de grade no AddToCart antes — anúncios hoje são por produto)
- **Status por fornecedor** quando o pedido tem split (hoje status é macro do pedido)
- **Frete real** (cálculo + rastreio) — placeholder atual `frete = 0`

### Outros itens prontos para encarar
- **Mídias de produto** (Storage Supabase) — bucket público para `produto_midias`
- **Catálogo público em `/catalogo`** (usar a view `anuncios_publicos`, com filtros por categoria/UF)
- **Índice de Liquidez** (job pg_cron ou Edge Function) — calcular `score` 0–100 por produto e gravar em `indice_liquidez`
- **Importação por planilha** (CSV/XLSX → produtos + grades + estoque)

---

## Estrutura do projeto

```
src/
  app/
    page.tsx                              # landing
    layout.tsx                            # root layout (fontes + tema)
    globals.css                           # tokens Neon Reef
    login/{page,LoginForm}.tsx
    signup/{page,SignupForm}.tsx
    auth/callback/route.ts                # exchange code for session
    onboarding/{page,OnboardingForm}.tsx  # cadastro empresa
    app/
      layout.tsx                          # sidebar + guard
      page.tsx                            # dashboard placeholder
      estoque/{page,novo/page,novo/NovoProdutoForm,[id]/page,[id]/NovaGradeForm}.tsx
      anuncios/{page,novo/page,novo/NovoAnuncioForm}.tsx
    actions/
      auth.ts            # signup/login/logout
      empresa.ts         # cadastro empresa
      produto.ts         # criar produto
      grade.ts           # criar grade + estoque inicial
      anuncio.ts         # criar/publicar/pausar anúncio
  components/
    brand/Logo.tsx
    ui/{button,input,label,card}.tsx
  lib/
    supabase/{client,server,middleware,types}.ts
    empresa.ts                            # getEmpresaAtiva()
    utils.ts                              # cn()
  proxy.ts                                # delega para supabase/middleware (Next 16: middleware→proxy)
supabase/
  migrations/
    20260604000001_init_identity.sql
    20260604000002_init_catalog.sql
    20260604000003_init_anuncios.sql
    20260604000004_fn_criar_empresa.sql
    20260604000005_fix_criar_empresa.sql
    20260604000006_init_pedidos.sql
    20260605000001_pedido_transicoes.sql
    20260605000002_indice_liquidez.sql
    20260605000003_financeiro.sql
    20260605000004_combos.sql
    20260605000005_notifs_recs.sql
    20260605000006_carteira.sql
    20260605000007_cron_liquidez.sql
scripts/
  db-migrate.mjs db-check.mjs git-push.ps1
brand/
  ARQUITETURA_BIGU.md  bigu_brandkit.png  ...
```

## Roadmap (status)

0. ✅ Landing validação
1. ✅ Auth + cadastro empresa + RLS multi-tenant
2. ✅ Catálogo + estoque + anúncios (busca pública ainda pendente)
3. ✅ Carrinho + pedido + transições (PIX/split real ainda pendente)
4. ✅ Módulo Encalhe + Índice de Liquidez (cron de recálculo automático pendente)
5. ✅ ERP base (financeiro) — lançamentos + auto-receita de pedidos
6. ✅ Combos multi-fornecedor (frete consolidado pendente)
7. ✅ PWA installable + notificações in-app + recomendações (web push real pendente)
8. ✅ Carteira Bigu (stub fintech: trigger credita venda paga, RPCs solicitar/cancelar saque) — integração BaaS real pendente

## Plano completo (revisão original)
`C:\Users\isaia\.claude\plans\splendid-pondering-widget.md`
