-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 12: Carteira virtual + saques (stub fintech)
-- Saldo por empresa, extrato, trigger creditando vendas pagas,
-- RPC solicitar_saque (pendente) e confirmar_saque (definitivo).
-- Integração real com BaaS (Dock/Swap/Pier) fica fora do escopo.
-- ────────────────────────────────────────────────────────────

do $$ begin
  create type carteira_tipo as enum ('credito', 'debito');
exception when duplicate_object then null; end $$;

do $$ begin
  create type carteira_categoria as enum (
    'venda', 'saque', 'deposito', 'taxa', 'estorno', 'ajuste'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type carteira_status as enum ('pendente', 'concluida', 'falhou', 'cancelada');
exception when duplicate_object then null; end $$;

create table if not exists public.carteiras (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  saldo numeric(14,2) not null default 0 check (saldo >= 0),
  pix_chave text,
  pix_tipo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_updated_at on public.carteiras;
create trigger set_updated_at before update on public.carteiras
  for each row execute function public.set_updated_at();

create table if not exists public.transacoes_carteira (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo carteira_tipo not null,
  categoria carteira_categoria not null,
  status carteira_status not null default 'concluida',
  valor numeric(14,2) not null check (valor > 0),
  descricao text not null,
  ref_pedido uuid references public.pedidos(id) on delete set null,
  ref_lancamento uuid references public.lancamentos(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists txc_empresa_idx on public.transacoes_carteira(empresa_id);
create index if not exists txc_status_idx on public.transacoes_carteira(status);
create index if not exists txc_created_idx on public.transacoes_carteira(created_at desc);

alter table public.carteiras            enable row level security;
alter table public.transacoes_carteira  enable row level security;

drop policy if exists carteira_select on public.carteiras;
create policy carteira_select on public.carteiras for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists carteira_update on public.carteiras;
create policy carteira_update on public.carteiras for update to authenticated
  using (empresa_id in (select public.minhas_empresas()))
  with check (empresa_id in (select public.minhas_empresas()));

drop policy if exists txc_select on public.transacoes_carteira;
create policy txc_select on public.transacoes_carteira for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

-- ─── trigger: lancamento pago vira crédito na carteira ───────
create or replace function public.creditar_venda_na_carteira()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if NEW.status = 'pago'
     and (OLD.status is distinct from 'pago')
     and NEW.tipo = 'receita'
     and NEW.origem = 'pedido' then
    insert into public.carteiras (empresa_id, saldo)
      values (NEW.empresa_id, 0)
      on conflict (empresa_id) do nothing;

    update public.carteiras
       set saldo = saldo + NEW.valor
     where empresa_id = NEW.empresa_id;

    insert into public.transacoes_carteira
      (empresa_id, tipo, categoria, status, valor, descricao,
       ref_pedido, ref_lancamento)
    values
      (NEW.empresa_id, 'credito', 'venda', 'concluida', NEW.valor,
       NEW.descricao, NEW.ref_pedido, NEW.id);
  end if;
  return NEW;
end;
$$;

drop trigger if exists creditar_venda_na_carteira on public.lancamentos;
create trigger creditar_venda_na_carteira
  after insert or update of status on public.lancamentos
  for each row execute function public.creditar_venda_na_carteira();

-- ─── RPCs de saque ───────────────────────────────────────────
create or replace function public.solicitar_saque(p_valor numeric, p_descricao text default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa uuid;
  v_saldo numeric;
  v_chave text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if p_valor is null or p_valor <= 0 then
    raise exception 'valor inválido';
  end if;

  select id into v_empresa
  from public.empresas
  where id in (select public.minhas_empresas())
  limit 1;
  if v_empresa is null then
    raise exception 'empresa ativa não encontrada';
  end if;

  -- garante carteira existindo
  insert into public.carteiras (empresa_id, saldo) values (v_empresa, 0)
    on conflict (empresa_id) do nothing;

  select saldo, pix_chave into v_saldo, v_chave
  from public.carteiras where empresa_id = v_empresa for update;

  if v_chave is null or v_chave = '' then
    raise exception 'cadastre uma chave PIX antes de sacar';
  end if;
  if v_saldo < p_valor then
    raise exception 'saldo insuficiente (disponível: %, solicitado: %)', v_saldo, p_valor;
  end if;

  -- reserva o valor: já debita do saldo para impedir double-spend
  update public.carteiras
     set saldo = saldo - p_valor
   where empresa_id = v_empresa;

  insert into public.transacoes_carteira
    (empresa_id, tipo, categoria, status, valor, descricao)
  values
    (v_empresa, 'debito', 'saque', 'pendente', p_valor,
     coalesce(p_descricao, 'Saque PIX para ' || v_chave))
  returning id into v_id;

  -- registra despesa prevista no financeiro
  insert into public.lancamentos
    (empresa_id, tipo, origem, status, valor, descricao, data_competencia)
  values
    (v_empresa, 'despesa', 'manual', 'previsto', p_valor,
     'Saque carteira (#' || left(v_id::text, 8) || ')', current_date);

  return v_id;
end;
$$;

create or replace function public.cancelar_saque(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa uuid;
  v_valor numeric;
  v_status carteira_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select empresa_id, valor, status into v_empresa, v_valor, v_status
  from public.transacoes_carteira
  where id = p_id and categoria = 'saque'
  for update;

  if v_empresa is null or v_empresa not in (select public.minhas_empresas()) then
    raise exception 'saque não encontrado';
  end if;
  if v_status <> 'pendente' then
    raise exception 'só dá para cancelar saque pendente (atual: %)', v_status;
  end if;

  update public.transacoes_carteira set status = 'cancelada' where id = p_id;
  -- devolve o saldo
  update public.carteiras set saldo = saldo + v_valor where empresa_id = v_empresa;
end;
$$;

revoke all on function public.solicitar_saque(numeric, text) from public, anon;
revoke all on function public.cancelar_saque(uuid)            from public, anon;
grant execute on function public.solicitar_saque(numeric, text) to authenticated;
grant execute on function public.cancelar_saque(uuid)           to authenticated;
