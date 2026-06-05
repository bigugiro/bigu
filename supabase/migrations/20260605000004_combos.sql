-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 10: Combos multi-fornecedor
-- Empresas montam combos a partir de anúncios (próprios e de outros).
-- View combos_publicos para o catálogo. Adição no carrinho expande
-- nos componentes via RPC adicionar_combo_ao_carrinho().
-- ────────────────────────────────────────────────────────────

-- ─── ENUM ────────────────────────────────────────────────────
do $$ begin
  create type combo_status as enum ('rascunho', 'ativo', 'pausado');
exception when duplicate_object then null; end $$;

-- ─── combos ──────────────────────────────────────────────────
create table if not exists public.combos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  titulo text not null,
  descricao text,
  desconto_pct numeric(5,2) not null default 0 check (desconto_pct between 0 and 90),
  status combo_status not null default 'rascunho',
  publicado_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists combos_empresa_idx on public.combos(empresa_id);
create index if not exists combos_status_idx on public.combos(status);

drop trigger if exists set_updated_at on public.combos;
create trigger set_updated_at before update on public.combos
  for each row execute function public.set_updated_at();

-- ─── combo_itens ─────────────────────────────────────────────
create table if not exists public.combo_itens (
  id uuid primary key default gen_random_uuid(),
  combo_id uuid not null references public.combos(id) on delete cascade,
  anuncio_id uuid not null references public.anuncios(id) on delete cascade,
  qtd int not null default 1 check (qtd > 0),
  created_at timestamptz not null default now(),
  unique (combo_id, anuncio_id)
);
create index if not exists combo_itens_combo_idx on public.combo_itens(combo_id);
create index if not exists combo_itens_anuncio_idx on public.combo_itens(anuncio_id);

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.combos enable row level security;
alter table public.combo_itens enable row level security;

-- combos: dono lê/escreve; autenticado lê ativos
drop policy if exists combos_owner on public.combos;
create policy combos_owner on public.combos for all to authenticated
  using (empresa_id in (select public.minhas_empresas()))
  with check (empresa_id in (select public.minhas_empresas()));

drop policy if exists combos_select_ativos on public.combos;
create policy combos_select_ativos on public.combos for select to authenticated
  using (status = 'ativo');

-- combo_itens: via combo
drop policy if exists combo_itens_owner on public.combo_itens;
create policy combo_itens_owner on public.combo_itens for all to authenticated
  using (
    exists (
      select 1 from public.combos c
      where c.id = combo_itens.combo_id
        and c.empresa_id in (select public.minhas_empresas())
    )
  )
  with check (
    exists (
      select 1 from public.combos c
      where c.id = combo_itens.combo_id
        and c.empresa_id in (select public.minhas_empresas())
    )
  );

drop policy if exists combo_itens_select_publico on public.combo_itens;
create policy combo_itens_select_publico on public.combo_itens for select to authenticated
  using (
    exists (
      select 1 from public.combos c
      where c.id = combo_itens.combo_id and c.status = 'ativo'
    )
  );

-- ─── View pública: combos ativos com totais ──────────────────
create or replace view public.combos_publicos as
select
  c.id,
  c.empresa_id,
  c.titulo,
  c.descricao,
  c.desconto_pct,
  c.publicado_em,
  e.razao_social as criador_nome,
  e.nome_fantasia as criador_fantasia,
  coalesce(t.qtd_itens, 0) as qtd_itens,
  coalesce(t.qtd_fornecedores, 0) as qtd_fornecedores,
  coalesce(t.preco_total, 0) as preco_total,
  coalesce(t.preco_total, 0) * (1 - c.desconto_pct / 100) as preco_com_desconto
from public.combos c
join public.empresas e on e.id = c.empresa_id
left join (
  select
    ci.combo_id,
    count(*) as qtd_itens,
    count(distinct a.empresa_id) as qtd_fornecedores,
    sum(
      ci.qtd
      * a.preco
      * (1 - coalesce(a.desconto_pct, 0) / 100)
    ) as preco_total
  from public.combo_itens ci
  join public.anuncios a on a.id = ci.anuncio_id
  group by ci.combo_id
) t on t.combo_id = c.id
where c.status = 'ativo';

grant select on public.combos_publicos to anon, authenticated;

-- ─── RPC: publicar/pausar ────────────────────────────────────
create or replace function public.publicar_combo(p_combo_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa uuid;
  v_n int;
begin
  select empresa_id into v_empresa from public.combos where id = p_combo_id;
  if v_empresa is null or v_empresa not in (select public.minhas_empresas()) then
    raise exception 'combo não encontrado';
  end if;
  select count(*) into v_n from public.combo_itens where combo_id = p_combo_id;
  if v_n < 2 then
    raise exception 'combo precisa ter pelo menos 2 itens para ser publicado';
  end if;
  update public.combos
     set status = 'ativo', publicado_em = coalesce(publicado_em, now())
   where id = p_combo_id;
end;
$$;

create or replace function public.pausar_combo(p_combo_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa uuid;
begin
  select empresa_id into v_empresa from public.combos where id = p_combo_id;
  if v_empresa is null or v_empresa not in (select public.minhas_empresas()) then
    raise exception 'combo não encontrado';
  end if;
  update public.combos set status = 'pausado' where id = p_combo_id;
end;
$$;

revoke all on function public.publicar_combo(uuid) from public, anon;
revoke all on function public.pausar_combo(uuid)   from public, anon;
grant execute on function public.publicar_combo(uuid) to authenticated;
grant execute on function public.pausar_combo(uuid)   to authenticated;

-- ─── RPC: adicionar combo ao carrinho ────────────────────────
-- Expande o combo em carrinho_itens (um por anúncio), aplicando o
-- desconto_pct do combo no preço unitário.
create or replace function public.adicionar_combo_ao_carrinho(p_combo_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_empresa uuid;
  v_carrinho uuid;
  v_desconto numeric(5,2);
  r record;
begin
  if v_user is null then
    raise exception 'not authenticated';
  end if;

  select empresa_id, desconto_pct into v_empresa, v_desconto
  from public.combos
  where id = p_combo_id and status = 'ativo';
  if v_empresa is null then
    raise exception 'combo não disponível';
  end if;

  -- empresa do comprador (primeira que ele participa)
  select id into v_empresa
  from public.empresas
  where id in (select public.minhas_empresas())
  limit 1;
  if v_empresa is null then
    raise exception 'sem empresa ativa';
  end if;

  -- carrinho aberto, cria se faltar
  select id into v_carrinho
  from public.carrinhos
  where comprador_empresa_id = v_empresa and status = 'aberto'
  limit 1;
  if v_carrinho is null then
    insert into public.carrinhos (comprador_empresa_id, status)
    values (v_empresa, 'aberto')
    returning id into v_carrinho;
  end if;

  for r in
    select
      ci.anuncio_id,
      ci.qtd,
      (a.preco * (1 - coalesce(a.desconto_pct, 0)/100) * (1 - v_desconto/100))::numeric(12,2) as preco_unit,
      a.empresa_id as fornecedor
    from public.combo_itens ci
    join public.anuncios a on a.id = ci.anuncio_id
    where ci.combo_id = p_combo_id and a.status = 'ativo'
  loop
    if r.fornecedor = v_empresa then
      continue; -- não compra de si mesmo
    end if;

    insert into public.carrinho_itens (carrinho_id, anuncio_id, qtd, preco_unit)
    values (v_carrinho, r.anuncio_id, r.qtd, r.preco_unit)
    on conflict (carrinho_id, anuncio_id) do update
      set qtd = public.carrinho_itens.qtd + excluded.qtd,
          preco_unit = excluded.preco_unit;
  end loop;

  return v_carrinho;
end;
$$;

revoke all on function public.adicionar_combo_ao_carrinho(uuid) from public, anon;
grant execute on function public.adicionar_combo_ao_carrinho(uuid) to authenticated;
