-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 8: Índice de Liquidez (módulo Encalhe)
-- Tabela indice_liquidez por produto + função recalcular
-- Score 0-100: quanto maior, mais líquido (gira). 0 = encalhe pesado.
-- ────────────────────────────────────────────────────────────

-- ─── ENUM zona ───────────────────────────────────────────────
do $$ begin
  create type liquidez_zona as enum ('saudavel', 'atencao', 'encalhe');
exception when duplicate_object then null; end $$;

-- ─── indice_liquidez ─────────────────────────────────────────
create table if not exists public.indice_liquidez (
  produto_id uuid primary key references public.produtos(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  score int not null default 0 check (score between 0 and 100),
  zona liquidez_zona not null default 'encalhe',
  saldo_total int not null default 0,
  dias_sem_movimento int not null default 0,
  saidas_30d int not null default 0,
  atualizado_em timestamptz not null default now()
);
create index if not exists indice_liquidez_empresa_idx on public.indice_liquidez(empresa_id);
create index if not exists indice_liquidez_zona_idx on public.indice_liquidez(zona);
create index if not exists indice_liquidez_score_idx on public.indice_liquidez(score);

alter table public.indice_liquidez enable row level security;

drop policy if exists indice_liquidez_select on public.indice_liquidez;
create policy indice_liquidez_select on public.indice_liquidez for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

-- (Inserts/updates ficam só na RPC SECURITY DEFINER abaixo.)

-- ─── recalcular_liquidez_empresa() ───────────────────────────
-- Recalcula o índice para todos os produtos da empresa do usuário.
-- Heurística MVP:
--   saldo = soma de estoque.saldo por produto
--   dias_sem_mov = dias desde último estoque_mov de saída ou entrada
--   saidas_30d = soma de qtd em estoque_mov tipo 'saida' nos últimos 30d
--   score = clamp(60 - dias_sem_mov + saidas_30d*4 - max(0, saldo-50)*0.2, 0, 100)
--   zona = score>=70 saudavel | score>=40 atencao | senão encalhe
create or replace function public.recalcular_liquidez_empresa()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_empresa uuid;
  v_count int := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  select id into v_empresa
  from public.empresas
  where id in (select public.minhas_empresas())
  limit 1;
  if v_empresa is null then
    raise exception 'empresa ativa não encontrada';
  end if;

  with saldo as (
    select g.produto_id, coalesce(sum(e.saldo), 0)::int as saldo_total
    from public.grades g
    left join public.estoque e
      on e.grade_id = g.id and e.empresa_id = v_empresa
    where g.produto_id in (
      select id from public.produtos where empresa_id = v_empresa
    )
    group by g.produto_id
  ),
  ultimo_mov as (
    select g.produto_id, max(m.created_at) as last_at
    from public.grades g
    join public.estoque_mov m
      on m.grade_id = g.id and m.empresa_id = v_empresa
    group by g.produto_id
  ),
  saidas as (
    select g.produto_id, coalesce(sum(m.qtd), 0)::int as saidas_30d
    from public.grades g
    left join public.estoque_mov m
      on m.grade_id = g.id and m.empresa_id = v_empresa
     and m.tipo = 'saida'
     and m.created_at >= now() - interval '30 days'
    where g.produto_id in (
      select id from public.produtos where empresa_id = v_empresa
    )
    group by g.produto_id
  ),
  base as (
    select
      p.id as produto_id,
      coalesce(s.saldo_total, 0) as saldo_total,
      case
        when u.last_at is null then 365
        else greatest(0, extract(day from (now() - u.last_at))::int)
      end as dias_sem_mov,
      coalesce(x.saidas_30d, 0) as saidas_30d
    from public.produtos p
    left join saldo s on s.produto_id = p.id
    left join ultimo_mov u on u.produto_id = p.id
    left join saidas x on x.produto_id = p.id
    where p.empresa_id = v_empresa
  ),
  scored as (
    select
      produto_id,
      saldo_total,
      dias_sem_mov,
      saidas_30d,
      least(
        100,
        greatest(
          0,
          60 - dias_sem_mov + saidas_30d * 4
            - greatest(0, saldo_total - 50)::numeric * 0.2
        )
      )::int as score
    from base
  )
  insert into public.indice_liquidez as i
    (produto_id, empresa_id, score, zona, saldo_total, dias_sem_movimento, saidas_30d, atualizado_em)
  select
    sc.produto_id,
    v_empresa,
    sc.score,
    (case
      when sc.score >= 70 then 'saudavel'::liquidez_zona
      when sc.score >= 40 then 'atencao'::liquidez_zona
      else 'encalhe'::liquidez_zona
    end),
    sc.saldo_total,
    sc.dias_sem_mov,
    sc.saidas_30d,
    now()
  from scored sc
  on conflict (produto_id) do update set
    score = excluded.score,
    zona = excluded.zona,
    saldo_total = excluded.saldo_total,
    dias_sem_movimento = excluded.dias_sem_movimento,
    saidas_30d = excluded.saidas_30d,
    atualizado_em = excluded.atualizado_em;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.recalcular_liquidez_empresa() from public, anon;
grant execute on function public.recalcular_liquidez_empresa() to authenticated;

-- ─── view produtos_com_liquidez ──────────────────────────────
-- Junta produto + score para a tela de ranking.
create or replace view public.produtos_com_liquidez as
select
  p.id,
  p.empresa_id,
  p.titulo,
  p.sku,
  p.status,
  coalesce(i.score, 0) as score,
  coalesce(i.zona, 'encalhe'::liquidez_zona) as zona,
  coalesce(i.saldo_total, 0) as saldo_total,
  coalesce(i.dias_sem_movimento, 999) as dias_sem_movimento,
  coalesce(i.saidas_30d, 0) as saidas_30d,
  i.atualizado_em
from public.produtos p
left join public.indice_liquidez i on i.produto_id = p.id;

grant select on public.produtos_com_liquidez to authenticated;
