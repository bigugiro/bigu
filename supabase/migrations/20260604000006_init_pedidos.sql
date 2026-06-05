-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 6: Comercial / pedidos (3.4 do doc)
-- carrinhos · carrinho_itens · pedidos · pedido_itens
-- + checkout atômico finalizar_pedido() (SECURITY DEFINER)
-- ────────────────────────────────────────────────────────────

-- ─── ENUMs ───────────────────────────────────────────────────
do $$ begin
  create type carrinho_status as enum ('aberto', 'finalizado', 'abandonado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type pedido_status as enum (
    'aguardando_pagamento', 'pago', 'em_separacao', 'enviado', 'entregue', 'cancelado'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type pagamento_metodo as enum ('pix', 'boleto', 'cartao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type pagamento_status as enum ('pendente', 'pago', 'estornado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type frete_status as enum ('pendente', 'postado', 'em_transito', 'entregue');
exception when duplicate_object then null; end $$;

-- ─── carrinhos ───────────────────────────────────────────────
create table if not exists public.carrinhos (
  id uuid primary key default gen_random_uuid(),
  comprador_empresa_id uuid not null references public.empresas(id) on delete cascade,
  status carrinho_status not null default 'aberto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists carrinhos_comprador_idx on public.carrinhos(comprador_empresa_id);
-- Um carrinho aberto por empresa
create unique index if not exists carrinhos_um_aberto
  on public.carrinhos(comprador_empresa_id) where status = 'aberto';

drop trigger if exists set_updated_at on public.carrinhos;
create trigger set_updated_at before update on public.carrinhos
  for each row execute function public.set_updated_at();

-- ─── carrinho_itens ──────────────────────────────────────────
create table if not exists public.carrinho_itens (
  id uuid primary key default gen_random_uuid(),
  carrinho_id uuid not null references public.carrinhos(id) on delete cascade,
  anuncio_id uuid not null references public.anuncios(id) on delete cascade,
  grade_id uuid references public.grades(id) on delete set null,
  qtd int not null check (qtd > 0),
  preco_unit numeric(12,2) not null check (preco_unit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (carrinho_id, anuncio_id)
);
create index if not exists carrinho_itens_carrinho_idx on public.carrinho_itens(carrinho_id);

drop trigger if exists set_updated_at on public.carrinho_itens;
create trigger set_updated_at before update on public.carrinho_itens
  for each row execute function public.set_updated_at();

-- ─── pedidos ─────────────────────────────────────────────────
create sequence if not exists public.pedidos_numero_seq;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  comprador_empresa_id uuid not null references public.empresas(id) on delete restrict,
  status pedido_status not null default 'aguardando_pagamento',
  subtotal numeric(12,2) not null default 0,
  frete numeric(12,2) not null default 0,
  desconto numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  forma_pagamento pagamento_metodo not null default 'pix',
  status_pagamento pagamento_status not null default 'pendente',
  status_frete frete_status not null default 'pendente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pedidos_comprador_idx on public.pedidos(comprador_empresa_id);
create index if not exists pedidos_status_idx on public.pedidos(status);

drop trigger if exists set_updated_at on public.pedidos;
create trigger set_updated_at before update on public.pedidos
  for each row execute function public.set_updated_at();

-- ─── pedido_itens (split por fornecedor) ─────────────────────
create table if not exists public.pedido_itens (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  fornecedor_empresa_id uuid not null references public.empresas(id) on delete restrict,
  anuncio_id uuid references public.anuncios(id) on delete set null,
  grade_id uuid references public.grades(id) on delete set null,
  titulo text not null,
  qtd int not null check (qtd > 0),
  preco_unit numeric(12,2) not null check (preco_unit >= 0),
  comissao_pct numeric(5,2) not null default 0,
  comissao_valor numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists pedido_itens_pedido_idx on public.pedido_itens(pedido_id);
create index if not exists pedido_itens_fornecedor_idx on public.pedido_itens(fornecedor_empresa_id);

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.carrinhos      enable row level security;
alter table public.carrinho_itens enable row level security;
alter table public.pedidos        enable row level security;
alter table public.pedido_itens   enable row level security;

-- carrinhos: só do comprador
drop policy if exists carrinhos_owner on public.carrinhos;
create policy carrinhos_owner on public.carrinhos for all to authenticated
  using (comprador_empresa_id in (select public.minhas_empresas()))
  with check (comprador_empresa_id in (select public.minhas_empresas()));

-- carrinho_itens: via carrinho
drop policy if exists carrinho_itens_owner on public.carrinho_itens;
create policy carrinho_itens_owner on public.carrinho_itens for all to authenticated
  using (
    exists (
      select 1 from public.carrinhos c
      where c.id = carrinho_itens.carrinho_id
        and c.comprador_empresa_id in (select public.minhas_empresas())
    )
  )
  with check (
    exists (
      select 1 from public.carrinhos c
      where c.id = carrinho_itens.carrinho_id
        and c.comprador_empresa_id in (select public.minhas_empresas())
    )
  );

-- pedidos: comprador vê os seus; fornecedor vê pedidos com itens dele
drop policy if exists pedidos_comprador_select on public.pedidos;
create policy pedidos_comprador_select on public.pedidos for select to authenticated
  using (comprador_empresa_id in (select public.minhas_empresas()));

drop policy if exists pedidos_fornecedor_select on public.pedidos;
create policy pedidos_fornecedor_select on public.pedidos for select to authenticated
  using (
    exists (
      select 1 from public.pedido_itens pi
      where pi.pedido_id = pedidos.id
        and pi.fornecedor_empresa_id in (select public.minhas_empresas())
    )
  );

-- pedido_itens: visível se o pedido for visível ao usuário
drop policy if exists pedido_itens_select on public.pedido_itens;
create policy pedido_itens_select on public.pedido_itens for select to authenticated
  using (
    fornecedor_empresa_id in (select public.minhas_empresas())
    or exists (
      select 1 from public.pedidos p
      where p.id = pedido_itens.pedido_id
        and p.comprador_empresa_id in (select public.minhas_empresas())
    )
  );

-- (Inserções em pedidos/pedido_itens são feitas só pela RPC SECURITY DEFINER abaixo.)

-- ─── Checkout atômico ────────────────────────────────────────
create or replace function public.finalizar_pedido(
  p_carrinho_id uuid,
  p_forma_pagamento pagamento_metodo default 'pix'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa_id uuid;
  v_pedido_id uuid;
  v_numero text;
  v_subtotal numeric(12,2);
  v_count int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  -- Carrinho precisa ser do comprador autenticado e estar aberto
  select comprador_empresa_id into v_empresa_id
  from public.carrinhos
  where id = p_carrinho_id and status = 'aberto';

  if v_empresa_id is null
     or v_empresa_id not in (select public.minhas_empresas()) then
    raise exception 'carrinho inválido';
  end if;

  select count(*) into v_count
  from public.carrinho_itens where carrinho_id = p_carrinho_id;
  if v_count = 0 then
    raise exception 'carrinho vazio';
  end if;

  select coalesce(sum(ci.qtd * ci.preco_unit), 0) into v_subtotal
  from public.carrinho_itens ci
  where ci.carrinho_id = p_carrinho_id;

  v_numero := 'BG-' || lpad(nextval('public.pedidos_numero_seq')::text, 6, '0');

  insert into public.pedidos (
    numero, comprador_empresa_id, status,
    subtotal, frete, desconto, total,
    forma_pagamento, status_pagamento, status_frete
  )
  values (
    v_numero, v_empresa_id, 'aguardando_pagamento',
    v_subtotal, 0, 0, v_subtotal,
    coalesce(p_forma_pagamento, 'pix'), 'pendente', 'pendente'
  )
  returning id into v_pedido_id;

  -- Copia itens resolvendo fornecedor (empresa do anúncio)
  insert into public.pedido_itens (
    pedido_id, fornecedor_empresa_id, anuncio_id, grade_id,
    titulo, qtd, preco_unit, comissao_pct, comissao_valor
  )
  select
    v_pedido_id,
    a.empresa_id,
    ci.anuncio_id,
    ci.grade_id,
    a.titulo,
    ci.qtd,
    ci.preco_unit,
    0,
    0
  from public.carrinho_itens ci
  join public.anuncios a on a.id = ci.anuncio_id
  where ci.carrinho_id = p_carrinho_id;

  -- Fecha o carrinho
  update public.carrinhos set status = 'finalizado' where id = p_carrinho_id;

  return v_pedido_id;
end;
$$;

revoke all on function public.finalizar_pedido(uuid, pagamento_metodo) from public, anon;
grant execute on function public.finalizar_pedido(uuid, pagamento_metodo) to authenticated;
