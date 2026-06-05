-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 13: pg_cron de recálculo automático do
-- Índice de Liquidez (diário às 03:30 BRT).
-- ────────────────────────────────────────────────────────────

create extension if not exists pg_cron;

-- ─── Função "all empresas" (sem auth.uid) ────────────────────
-- Reaproveita a mesma heurística da recalcular_liquidez_empresa(),
-- mas itera todas as empresas. Roda como SECURITY DEFINER do owner
-- da função (postgres) sem dependência de sessão autenticada.
create or replace function public.recalcular_liquidez_todas_empresas()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int := 0;
begin
  with saldo as (
    select g.produto_id, e.empresa_id, coalesce(sum(es.saldo), 0)::int as saldo_total
    from public.grades g
    join public.produtos p on p.id = g.produto_id
    join public.empresas e on e.id = p.empresa_id
    left join public.estoque es
      on es.grade_id = g.id and es.empresa_id = e.id
    group by g.produto_id, e.empresa_id
  ),
  ultimo_mov as (
    select g.produto_id, p.empresa_id, max(m.created_at) as last_at
    from public.grades g
    join public.produtos p on p.id = g.produto_id
    join public.estoque_mov m
      on m.grade_id = g.id and m.empresa_id = p.empresa_id
    group by g.produto_id, p.empresa_id
  ),
  saidas as (
    select g.produto_id, p.empresa_id,
           coalesce(sum(m.qtd), 0)::int as saidas_30d
    from public.grades g
    join public.produtos p on p.id = g.produto_id
    left join public.estoque_mov m
      on m.grade_id = g.id and m.empresa_id = p.empresa_id
     and m.tipo = 'saida'
     and m.created_at >= now() - interval '30 days'
    group by g.produto_id, p.empresa_id
  ),
  base as (
    select
      p.id as produto_id,
      p.empresa_id,
      coalesce(s.saldo_total, 0) as saldo_total,
      case
        when u.last_at is null then 365
        else greatest(0, extract(day from (now() - u.last_at))::int)
      end as dias_sem_mov,
      coalesce(x.saidas_30d, 0) as saidas_30d
    from public.produtos p
    left join saldo s on s.produto_id = p.id and s.empresa_id = p.empresa_id
    left join ultimo_mov u on u.produto_id = p.id and u.empresa_id = p.empresa_id
    left join saidas x on x.produto_id = p.id and x.empresa_id = p.empresa_id
  ),
  scored as (
    select
      produto_id,
      empresa_id,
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
    sc.empresa_id,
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

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

revoke all on function public.recalcular_liquidez_todas_empresas() from public, anon, authenticated;

-- ─── Cria notificações para produtos que viraram "encalhe" ──
create or replace function public.notificar_encalhe()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted int;
begin
  with novos as (
    -- produtos em encalhe que ainda não receberam aviso recente (últimos 7d)
    select i.produto_id, i.empresa_id, p.titulo
    from public.indice_liquidez i
    join public.produtos p on p.id = i.produto_id
    where i.zona = 'encalhe'
      and not exists (
        select 1 from public.notificacoes n
        where n.empresa_id = i.empresa_id
          and n.ref_produto = i.produto_id
          and n.tipo = 'encalhe_detectado'
          and n.created_at >= now() - interval '7 days'
      )
  ),
  ins as (
    insert into public.notificacoes
      (empresa_id, tipo, titulo, body, href, ref_produto)
    select
      empresa_id,
      'encalhe_detectado',
      'Produto em encalhe',
      'O produto "' || titulo || '" entrou na zona de encalhe. Considere criar um anúncio com desconto.',
      '/app/liquidez',
      produto_id
    from novos
    returning 1
  )
  select count(*) into v_inserted from ins;
  return v_inserted;
end;
$$;
revoke all on function public.notificar_encalhe() from public, anon, authenticated;

-- ─── Schedule: 03:30 UTC todos os dias (≈00:30 BRT) ──────────
-- pg_cron usa cron syntax do GMT. 06:30 UTC = 03:30 BRT (UTC-3).
-- Limpa schedules anteriores com o mesmo nome.
do $$
begin
  perform cron.unschedule('bigu_recalc_liquidez');
exception when others then null;
end $$;

select cron.schedule(
  'bigu_recalc_liquidez',
  '30 6 * * *',  -- 06:30 UTC = 03:30 BRT
  $$ select public.recalcular_liquidez_todas_empresas(); select public.notificar_encalhe(); $$
);
