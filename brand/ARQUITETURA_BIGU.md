# Bigu — Documento de Arquitetura & Modelo de Dados

> **Plataforma Nacional de Giro de Estoque da Moda**
> *Estoque parado vira caixa. Oportunidade vira giro.*
>
> Versão 0.1 · 2026-06-03 · Stack: Supabase + Next.js (PWA)

---

## 1. Visão técnica

Decisão central: **uma única linguagem (TypeScript) full-stack**, banco **Postgres gerenciado (Supabase)** com Row Level Security para isolar dados por empresa (multi-tenant), e frontend **Next.js servido como PWA instalável**. Isso minimiza superfície de manutenção para equipe enxuta e reaproveita seu domínio Supabase já existente.

```
┌──────────────────────────────────────────────────────────────┐
│                        CLIENTES                                │
│   Web (Next.js)   ·   PWA instalável   ·   (futuro: nativo)    │
└───────────────┬───────────────────────────┬──────────────────┘
                │ HTTPS / Supabase JS         │
        ┌───────▼────────┐          ┌─────────▼─────────┐
        │  Next.js App    │          │  Supabase Edge     │
        │  (Vercel)       │          │  Functions (Deno)  │
        │  - SSR/ISR      │          │  - webhooks PIX    │
        │  - Server Actions│         │  - jobs/cron       │
        │  - API routes   │          │  - cálculos pesados│
        └───────┬─────────┘          └─────────┬─────────┘
                │                               │
        ┌───────▼───────────────────────────────▼─────────┐
        │                  SUPABASE                          │
        │  Postgres + RLS  ·  Auth  ·  Storage (fotos/vídeo) │
        │  Realtime  ·  pg_cron  ·  pgvector (IA futura)     │
        └───────┬───────────────────────────────────────────┘
                │ integrações
   ┌────────────┼─────────────┬──────────────┬──────────────┐
   ▼            ▼             ▼              ▼              ▼
Gateway      Frete        Tiny ERP        E-mail/        Antifraude
PIX+split    (Melhor      (sync opcional   WhatsApp       (gateway)
(Pagar.me/   Envio/       fornecedores)    (Resend/
 Stripe)     Frenet)                        Z-API)
```

### Stack escolhida

| Camada | Ferramenta | Motivo |
|--------|-----------|--------|
| Banco | **Supabase Postgres** | Gerenciado, RLS multi-tenant, você já domina |
| Auth | **Supabase Auth** | E-mail/OTP, social, JWT pronto |
| Arquivos | **Supabase Storage** | Fotos/vídeos de produto com CDN |
| Backend lógico | **Next.js Server Actions + Edge Functions (Deno)** | TS único; Edge para webhooks/cron |
| Frontend | **Next.js 15 (App Router) + React 19** | SSR/ISR, SEO p/ catálogo público |
| UI | **Tailwind + shadcn/ui** | Velocidade, consistência, tema Bigu |
| PWA | **next-pwa / Serwist** | Instalável, offline básico, push |
| Pagamentos | **Pagar.me ou Mercado Pago** (split + PIX) | Split de marketplace nativo no BR |
| Frete | **Melhor Envio / Frenet** | Cálculo + etiqueta, consolidação |
| Fila/Cron | **pg_cron + Edge Functions** | Sem Redis/Celery no início |
| Observabilidade | **Sentry + Vercel Analytics + Supabase logs** | |
| IA (Fase 6) | **pgvector + API Claude/embeddings** | Sobre o dado já acumulado |
| Hospedagem | **Vercel (web) + Supabase (dados)** | Zero infra para manter no início |

> Quando ERP/financeiro/fintech crescerem em complexidade, extraímos serviços dedicados (aí sim Django ou um serviço Node) — mas só sob demanda real, não antecipadamente.

---

## 2. Multi-tenancy & segurança

- Toda tabela de negócio carrega `empresa_id`.
- **RLS** garante que cada usuário só enxerga dados da(s) empresa(s) a que pertence (tabela `membros`).
- Papéis: `owner`, `admin`, `comercial`, `financeiro`, `estoque`, `comprador`.
- Uma empresa pode ser **fornecedor**, **comprador**, ou **ambos** (flag), o que é comum no atacado.
- Dados públicos do catálogo (anúncios ativos) expostos via *view* com RLS de leitura aberta.

---

## 3. Modelo de dados (núcleo)

Agrupado por domínio. PK = `id uuid default gen_random_uuid()`. Timestamps `created_at`/`updated_at` em todas.

### 3.1 Identidade & organização
```
usuarios            (id, auth_uid, nome, email, telefone, avatar_url)
empresas            (id, razao_social, nome_fantasia, cnpj, tipo[fornecedor|comprador|ambos],
                     regiao_uf, cidade, logo_url, status, plano)
membros             (id, empresa_id→empresas, usuario_id→usuarios, papel, status)
enderecos           (id, empresa_id, tipo[fiscal|entrega|coleta], cep, logradouro, ...)
```

### 3.2 Catálogo & estoque (ERP base)
```
categorias          (id, nome, slug, parent_id→categorias)        # árvore
colecoes            (id, empresa_id, nome, estacao, ano)
produtos            (id, empresa_id, sku, titulo, descricao, categoria_id,
                     colecao_id, genero, composicao, peso_g, status,
                     preco_custo, preco_tabela,
                     data_lancamento, data_ultimo_giro)            # ← chave p/ Encalhe
produto_midias      (id, produto_id, tipo[foto|video], url, ordem)
grades              (id, produto_id, cor, tamanho, codigo_barras)   # variação (SKU filho)
estoque             (id, grade_id→grades, empresa_id, saldo, reservado, deposito)
estoque_mov         (id, grade_id, tipo[entrada|saida|ajuste|reserva], qtd, motivo, ref_pedido)
inventarios         (id, empresa_id, data, status, observacao)
inventario_itens    (id, inventario_id, grade_id, saldo_sistema, saldo_contado)
```

### 3.3 Marketplace / anúncios
```
anuncios            (id, produto_id, empresa_id, tipo[avulsa|kit|lote|combo],
                     preco, desconto_pct, qtd_minima, qtd_disponivel,
                     motivo[ponta_grade|sobra_colecao|excesso|devolucao],
                     status[rascunho|ativo|pausado|esgotado], destaque)
anuncio_grades      (id, anuncio_id, grade_id, qtd)                 # o que compõe o anúncio
combos              (id, titulo, preco_total, desconto_pct, status) # multi-fornecedor
combo_itens         (id, combo_id, anuncio_id, qtd)
favoritos           (id, comprador_empresa_id, anuncio_id)
avaliacoes          (id, pedido_id, autor_empresa_id, alvo_empresa_id, nota, comentario)
```

### 3.4 Comercial / pedidos
```
carrinhos           (id, comprador_empresa_id, status)
carrinho_itens      (id, carrinho_id, anuncio_id, grade_id, qtd, preco_unit)
pedidos             (id, numero, comprador_empresa_id, status,
                     subtotal, frete, desconto, total,
                     forma_pagamento, status_pagamento, status_frete)
pedido_itens        (id, pedido_id, fornecedor_empresa_id, anuncio_id, grade_id,
                     qtd, preco_unit, comissao_pct, comissao_valor)   # split por fornecedor
orcamentos          (id, ...)                                          # pré-pedido
```
> Um pedido pode ter itens de **vários fornecedores** (combo). O `split` de pagamento usa `comissao_*` por item.

### 3.5 Financeiro
```
faturas             (id, pedido_id, empresa_id, tipo[receber|pagar], valor, vencimento, status)
pagamentos          (id, pedido_id, gateway_id, metodo[pix|cartao], valor,
                     status, payload_jsonb)
splits              (id, pagamento_id, empresa_id, valor, tipo[fornecedor|plataforma])
carteira            (id, empresa_id, saldo_disponivel, saldo_bloqueado)
carteira_mov        (id, carteira_id, tipo, valor, ref)
comissoes           (id, pedido_item_id, valor, status)
# Fintech (Fase 7, via parceiro): recebiveis, antecipacoes, creditos
```

### 3.6 Logística
```
fretes_cotacao      (id, pedido_id, transportadora, prazo_dias, valor, payload_jsonb)
envios              (id, pedido_id, fornecedor_empresa_id, status,
                     codigo_rastreio, etiqueta_url, peso_g, cubagem)
envios_consolidados (id, hub_regiao, status)                         # frete consolidado
```

### 3.7 Inteligência — **Índice de Liquidez (diferencial proprietário)**
```
indice_liquidez     (id, produto_id, empresa_id, data_calculo,
                     dias_parado, margem_pct, volume, fator_sazonal,
                     score numeric)   # 0–100
campanhas           (id, empresa_id, tipo[liquidacao|sazonal], regra_jsonb, status)
campanha_anuncios   (id, campanha_id, anuncio_id)
cupons              (id, codigo, tipo, valor, validade, limite_uso)
```
**Score (v1, ajustável):**
```
score = 100
      - peso_dias  * f(dias_parado)        # quanto mais parado, menor
      - peso_giro  * (1 - giro_recente)
      + peso_marg  * margem_norm
      + peso_saz   * fator_sazonal
classificação: ≥70 Normal · 50–69 Atenção · 40–49 Encalhado · <40 Crítico
→ score < 40 entra automaticamente em campanha de liquidação (pg_cron diário)
```

### 3.8 Plataforma / auditoria
```
notificacoes        (id, usuario_id, tipo, payload_jsonb, lida)
audit_log           (id, empresa_id, usuario_id, acao, entidade, antes_jsonb, depois_jsonb)
integracoes         (id, empresa_id, provedor[tiny|melhor_envio|...], credenciais_jsonb, status)
```

---

## 4. Jobs agendados (pg_cron + Edge Functions)
- **Diário:** recalcular `indice_liquidez` de todos os produtos ativos; mover score<40 p/ campanha.
- **Diário:** atualizar `data_ultimo_giro` a partir de `estoque_mov`.
- **Horário:** reconciliar pagamentos pendentes com o gateway.
- **Sob evento:** webhook PIX → confirma `pagamentos` → libera `splits` → notifica.

---

## 5. Roadmap de execução (reordenado por risco/valor)

| Fase | Entregável | Tabelas envolvidas |
|------|-----------|-------------------|
| 0 | Landing validação + waitlist | `usuarios`, `empresas` (lead) |
| 1 | Auth + cadastro empresa + RLS | 3.1 |
| 2 | Catálogo + anúncios + busca | 3.2, 3.3 |
| 3 | Carrinho + pedido + PIX/split | 3.4, 3.5 (parcial) |
| 4 | Módulo Encalhe + Índice Liquidez | 3.7 |
| 5 | ERP base (estoque/financeiro) | 3.2, 3.5 |
| 6 | Combos + frete consolidado | 3.3, 3.6 |
| 7 | PWA push + IA recomendação | pgvector |
| 8+ | Fintech via parceiro | 3.5 (fintech) |

---

## 6. O que precisa de você (não delegável)
- CNPJ + responsável legal → conta no **gateway de pagamento** (KYC).
- Conta **Vercel**, **Supabase** (ou eu crio e você assume billing), **domínio bigu**.
- Contas **Google Play / App Store** (só na Fase nativa).
- Decisões da **camada fintech** (estrutura regulada — pluga parceiro, não constrói).

## 7. O que eu executo sozinho (com acessos)
Todo o código (Next.js + Edge Functions), schema/migrations Supabase, RLS, integrações (gateway, frete, Tiny), brand assets, testes, deploy CI/CD, documentação.
