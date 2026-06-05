-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 11: Notificações in-app + recomendações
-- Tabela notificacoes (por empresa), triggers que criam notif
-- em eventos de pedido, e RPC recomendacoes_para_empresa().
-- ────────────────────────────────────────────────────────────

do $$ begin
  create type notif_tipo as enum (
    'pedido_recebido',     -- fornecedor: novo pedido pago
    'pedido_pago',         -- comprador: confirmação
    'pedido_enviado',      -- comprador: fornecedor despachou
    'pedido_entregue',     -- ambos: encerramento
    'encalhe_detectado',   -- vendedor: produto entrou em encalhe
    'sugestao'             -- recomendação genérica
  );
exception when duplicate_object then null; end $$;

create table if not exists public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo notif_tipo not null,
  titulo text not null,
  body text,
  href text,
  ref_pedido uuid references public.pedidos(id) on delete set null,
  ref_produto uuid references public.produtos(id) on delete set null,
  lida boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notif_empresa_idx on public.notificacoes(empresa_id);
create index if not exists notif_naolidas_idx on public.notificacoes(empresa_id) where lida = false;
create index if not exists notif_created_idx on public.notificacoes(created_at desc);

alter table public.notificacoes enable row level security;

drop policy if exists notif_select on public.notificacoes;
create policy notif_select on public.notificacoes for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists notif_update on public.notificacoes;
create policy notif_update on public.notificacoes for update to authenticated
  using (empresa_id in (select public.minhas_empresas()))
  with check (empresa_id in (select public.minhas_empresas()));

-- (inserts ficam via SECURITY DEFINER nos triggers)

-- ─── Trigger no status do pedido ─────────────────────────────
create or replace function public.notifs_do_pedido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fid uuid;
begin
  if NEW.status is null or NEW.status = OLD.status then
    return NEW;
  end if;

  if NEW.status = 'pago' then
    -- comprador: confirmação
    insert into public.notificacoes (empresa_id, tipo, titulo, body, href, ref_pedido)
    values (
      NEW.comprador_empresa_id,
      'pedido_pago',
      'Pagamento confirmado',
      'O pedido ' || NEW.numero || ' foi marcado como pago.',
      '/app/pedidos/' || NEW.id,
      NEW.id
    );
    -- fornecedores: novo pedido pra separar
    for fid in
      select distinct fornecedor_empresa_id
      from public.pedido_itens
      where pedido_id = NEW.id
    loop
      insert into public.notificacoes (empresa_id, tipo, titulo, body, href, ref_pedido)
      values (
        fid,
        'pedido_recebido',
        'Novo pedido pago',
        'Você recebeu o pedido ' || NEW.numero || ' para separar.',
        '/app/pedidos/' || NEW.id,
        NEW.id
      );
    end loop;
  elsif NEW.status = 'enviado' then
    insert into public.notificacoes (empresa_id, tipo, titulo, body, href, ref_pedido)
    values (
      NEW.comprador_empresa_id,
      'pedido_enviado',
      'Pedido enviado',
      'O pedido ' || NEW.numero || ' foi despachado.',
      '/app/pedidos/' || NEW.id,
      NEW.id
    );
  elsif NEW.status = 'entregue' then
    insert into public.notificacoes (empresa_id, tipo, titulo, body, href, ref_pedido)
    values (
      NEW.comprador_empresa_id,
      'pedido_entregue',
      'Pedido entregue',
      'O pedido ' || NEW.numero || ' foi marcado como entregue.',
      '/app/pedidos/' || NEW.id,
      NEW.id
    );
    for fid in
      select distinct fornecedor_empresa_id
      from public.pedido_itens
      where pedido_id = NEW.id
    loop
      insert into public.notificacoes (empresa_id, tipo, titulo, body, href, ref_pedido)
      values (
        fid,
        'pedido_entregue',
        'Pedido concluído',
        'Pedido ' || NEW.numero || ' marcado como entregue pelo comprador.',
        '/app/pedidos/' || NEW.id,
        NEW.id
      );
    end loop;
  end if;

  return NEW;
end;
$$;

drop trigger if exists notifs_do_pedido on public.pedidos;
create trigger notifs_do_pedido
  after update of status on public.pedidos
  for each row execute function public.notifs_do_pedido();

-- ─── Marcar todas como lida ──────────────────────────────────
create or replace function public.marcar_notificacoes_lidas()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  update public.notificacoes
     set lida = true
   where lida = false
     and empresa_id in (select public.minhas_empresas());
  get diagnostics v = row_count;
  return v;
end;
$$;
revoke all on function public.marcar_notificacoes_lidas() from public, anon;
grant execute on function public.marcar_notificacoes_lidas() to authenticated;

-- ─── Recomendações ───────────────────────────────────────────
-- Sugere anúncios ativos de fornecedores cujos produtos têm boa
-- liquidez (score >= 60), ordenados por score desc, excluindo a
-- própria empresa e o que já está no carrinho aberto.
create or replace function public.recomendacoes_para_empresa()
returns table (
  anuncio_id uuid,
  titulo text,
  preco numeric,
  desconto_pct numeric,
  fornecedor_nome text,
  motivo text
)
language sql
stable
security definer
set search_path = public
as $$
  with minha as (
    select id from public.empresas where id in (select public.minhas_empresas()) limit 1
  ),
  carrinho_abertos as (
    select ci.anuncio_id
    from public.carrinhos c
    join public.carrinho_itens ci on ci.carrinho_id = c.id
    where c.status = 'aberto'
      and c.comprador_empresa_id in (select id from minha)
  )
  select
    a.id as anuncio_id,
    a.titulo,
    a.preco,
    coalesce(a.desconto_pct, 0) as desconto_pct,
    e.nome_fantasia,
    case
      when coalesce(a.desconto_pct, 0) >= 30 then 'desconto pesado'
      when avg(i.score) over (partition by a.empresa_id) >= 75 then 'fornecedor de alta liquidez'
      else 'pode te interessar'
    end as motivo
  from public.anuncios a
  join public.empresas e on e.id = a.empresa_id
  left join public.indice_liquidez i on i.produto_id = a.produto_id
  where a.status = 'ativo'
    and a.empresa_id not in (select id from minha)
    and a.id not in (select anuncio_id from carrinho_abertos)
  order by
    coalesce(i.score, 50) desc,
    a.publicado_em desc nulls last
  limit 6;
$$;
revoke all on function public.recomendacoes_para_empresa() from public, anon;
grant execute on function public.recomendacoes_para_empresa() to authenticated;
