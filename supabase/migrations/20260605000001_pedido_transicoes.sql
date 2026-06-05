-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 7: transições de status do pedido
-- RPCs SECURITY DEFINER que validam papel (comprador/fornecedor)
-- e fazem a transição apenas a partir dos status válidos.
-- ────────────────────────────────────────────────────────────

-- ─── helpers internos ──────────────────────────────────────
-- Retorna true se o usuário atual é comprador do pedido.
create or replace function public.eh_comprador_do_pedido(p_pedido_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pedidos p
    where p.id = p_pedido_id
      and p.comprador_empresa_id in (select public.minhas_empresas())
  );
$$;

-- Retorna true se o usuário atual é fornecedor de pelo menos um item do pedido.
create or replace function public.eh_fornecedor_do_pedido(p_pedido_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pedido_itens pi
    where pi.pedido_id = p_pedido_id
      and pi.fornecedor_empresa_id in (select public.minhas_empresas())
  );
$$;

revoke all on function public.eh_comprador_do_pedido(uuid) from public, anon;
revoke all on function public.eh_fornecedor_do_pedido(uuid) from public, anon;
grant execute on function public.eh_comprador_do_pedido(uuid) to authenticated;
grant execute on function public.eh_fornecedor_do_pedido(uuid) to authenticated;

-- ─── simular_pagamento_pedido ──────────────────────────────
-- Comprador confirma o pagamento (placeholder do gateway PIX).
-- aguardando_pagamento → pago (status_pagamento = pago)
create or replace function public.simular_pagamento_pedido(p_pedido_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status pedido_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.eh_comprador_do_pedido(p_pedido_id) then
    raise exception 'somente o comprador pode confirmar o pagamento';
  end if;

  select status into v_status from public.pedidos where id = p_pedido_id for update;
  if v_status is null then
    raise exception 'pedido não encontrado';
  end if;
  if v_status <> 'aguardando_pagamento' then
    raise exception 'pedido não está aguardando pagamento (status atual: %)', v_status;
  end if;

  update public.pedidos
     set status = 'pago',
         status_pagamento = 'pago'
   where id = p_pedido_id;
end;
$$;

-- ─── marcar_em_separacao ───────────────────────────────────
-- Fornecedor começa a separar os itens. pago → em_separacao.
create or replace function public.marcar_em_separacao(p_pedido_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status pedido_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.eh_fornecedor_do_pedido(p_pedido_id) then
    raise exception 'somente um fornecedor do pedido pode marcar em separação';
  end if;

  select status into v_status from public.pedidos where id = p_pedido_id for update;
  if v_status is null then
    raise exception 'pedido não encontrado';
  end if;
  if v_status <> 'pago' then
    raise exception 'pedido precisa estar pago (status atual: %)', v_status;
  end if;

  update public.pedidos set status = 'em_separacao' where id = p_pedido_id;
end;
$$;

-- ─── marcar_enviado ────────────────────────────────────────
-- Fornecedor despacha o pedido. em_separacao → enviado + status_frete=postado.
create or replace function public.marcar_enviado(p_pedido_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status pedido_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.eh_fornecedor_do_pedido(p_pedido_id) then
    raise exception 'somente um fornecedor do pedido pode marcar como enviado';
  end if;

  select status into v_status from public.pedidos where id = p_pedido_id for update;
  if v_status is null then
    raise exception 'pedido não encontrado';
  end if;
  if v_status <> 'em_separacao' then
    raise exception 'pedido precisa estar em separação (status atual: %)', v_status;
  end if;

  update public.pedidos
     set status = 'enviado',
         status_frete = 'postado'
   where id = p_pedido_id;
end;
$$;

-- ─── marcar_entregue ───────────────────────────────────────
-- Comprador confirma o recebimento. enviado → entregue + status_frete=entregue.
create or replace function public.marcar_entregue(p_pedido_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status pedido_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.eh_comprador_do_pedido(p_pedido_id) then
    raise exception 'somente o comprador pode confirmar o recebimento';
  end if;

  select status into v_status from public.pedidos where id = p_pedido_id for update;
  if v_status is null then
    raise exception 'pedido não encontrado';
  end if;
  if v_status <> 'enviado' then
    raise exception 'pedido precisa estar enviado (status atual: %)', v_status;
  end if;

  update public.pedidos
     set status = 'entregue',
         status_frete = 'entregue'
   where id = p_pedido_id;
end;
$$;

-- ─── cancelar_pedido ───────────────────────────────────────
-- Comprador cancela enquanto ainda não foi pago.
create or replace function public.cancelar_pedido(p_pedido_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status pedido_status;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if not public.eh_comprador_do_pedido(p_pedido_id) then
    raise exception 'somente o comprador pode cancelar o pedido';
  end if;

  select status into v_status from public.pedidos where id = p_pedido_id for update;
  if v_status is null then
    raise exception 'pedido não encontrado';
  end if;
  if v_status <> 'aguardando_pagamento' then
    raise exception 'só é possível cancelar enquanto aguarda pagamento (status atual: %)', v_status;
  end if;

  update public.pedidos set status = 'cancelado' where id = p_pedido_id;
end;
$$;

-- ─── grants ────────────────────────────────────────────────
revoke all on function public.simular_pagamento_pedido(uuid) from public, anon;
revoke all on function public.marcar_em_separacao(uuid)      from public, anon;
revoke all on function public.marcar_enviado(uuid)           from public, anon;
revoke all on function public.marcar_entregue(uuid)          from public, anon;
revoke all on function public.cancelar_pedido(uuid)          from public, anon;

grant execute on function public.simular_pagamento_pedido(uuid) to authenticated;
grant execute on function public.marcar_em_separacao(uuid)      to authenticated;
grant execute on function public.marcar_enviado(uuid)           to authenticated;
grant execute on function public.marcar_entregue(uuid)          to authenticated;
grant execute on function public.cancelar_pedido(uuid)          to authenticated;
