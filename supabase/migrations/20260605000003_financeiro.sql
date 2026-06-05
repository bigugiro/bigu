-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 9: Financeiro (ERP base)
-- lancamentos: receita/despesa por empresa, prevista ou paga,
-- com referência ao pedido quando vier do marketplace.
-- Integração com pedidos: quando pago, gera receita "prevista"
-- por fornecedor; quando entregue, baixa para "pago".
-- ────────────────────────────────────────────────────────────

-- ─── ENUMs ───────────────────────────────────────────────────
do $$ begin
  create type lancamento_tipo as enum ('receita', 'despesa');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lancamento_status as enum ('previsto', 'pago', 'cancelado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type lancamento_origem as enum ('pedido', 'manual', 'taxa', 'frete');
exception when duplicate_object then null; end $$;

-- ─── lancamentos ─────────────────────────────────────────────
create table if not exists public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo lancamento_tipo not null,
  origem lancamento_origem not null default 'manual',
  status lancamento_status not null default 'previsto',
  valor numeric(12,2) not null check (valor >= 0),
  descricao text not null,
  data_competencia date not null default current_date,
  data_pagamento date,
  ref_pedido uuid references public.pedidos(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lancamentos_empresa_idx on public.lancamentos(empresa_id);
create index if not exists lancamentos_competencia_idx on public.lancamentos(data_competencia desc);
create index if not exists lancamentos_status_idx on public.lancamentos(status);
create index if not exists lancamentos_pedido_idx on public.lancamentos(ref_pedido) where ref_pedido is not null;

drop trigger if exists set_updated_at on public.lancamentos;
create trigger set_updated_at before update on public.lancamentos
  for each row execute function public.set_updated_at();

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.lancamentos enable row level security;

drop policy if exists lancamentos_select on public.lancamentos;
create policy lancamentos_select on public.lancamentos for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists lancamentos_insert on public.lancamentos;
create policy lancamentos_insert on public.lancamentos for insert to authenticated
  with check (empresa_id in (select public.minhas_empresas()));

drop policy if exists lancamentos_update on public.lancamentos;
create policy lancamentos_update on public.lancamentos for update to authenticated
  using (empresa_id in (select public.minhas_empresas()))
  with check (empresa_id in (select public.minhas_empresas()));

drop policy if exists lancamentos_delete on public.lancamentos;
create policy lancamentos_delete on public.lancamentos for delete to authenticated
  using (
    empresa_id in (select public.minhas_empresas())
    and origem = 'manual'
  );

-- ─── trigger: pedido.status mudou ────────────────────────────
-- Cria receita "prevista" por fornecedor quando o pedido vira 'pago'.
-- Marca receitas como "pago" quando o pedido vira 'entregue'.
-- Cancela receitas previstas se o pedido for 'cancelado'.
create or replace function public.lancamentos_do_pedido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  if NEW.status is null or NEW.status = OLD.status then
    return NEW;
  end if;

  -- pago: criar receitas previstas por fornecedor (uma linha por fornecedor)
  if NEW.status = 'pago' and OLD.status = 'aguardando_pagamento' then
    for r in
      select fornecedor_empresa_id,
             sum(qtd * preco_unit)::numeric(12,2) as total
      from public.pedido_itens
      where pedido_id = NEW.id
      group by fornecedor_empresa_id
    loop
      insert into public.lancamentos (
        empresa_id, tipo, origem, status, valor, descricao,
        data_competencia, ref_pedido
      ) values (
        r.fornecedor_empresa_id,
        'receita',
        'pedido',
        'previsto',
        r.total,
        'Venda ' || NEW.numero,
        current_date,
        NEW.id
      );
    end loop;
  end if;

  -- entregue: marca receitas como pagas
  if NEW.status = 'entregue' then
    update public.lancamentos
       set status = 'pago',
           data_pagamento = current_date
     where ref_pedido = NEW.id
       and tipo = 'receita'
       and status = 'previsto';
  end if;

  -- cancelado: cancela as previstas
  if NEW.status = 'cancelado' then
    update public.lancamentos
       set status = 'cancelado'
     where ref_pedido = NEW.id
       and status = 'previsto';
  end if;

  return NEW;
end;
$$;

drop trigger if exists lancamentos_do_pedido on public.pedidos;
create trigger lancamentos_do_pedido
  after update of status on public.pedidos
  for each row execute function public.lancamentos_do_pedido();
