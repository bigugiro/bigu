-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 4: função atômica de onboarding de empresa
--
-- Problema resolvido: criar empresa via `insert().select()` dispara a
-- policy de SELECT de `empresas` (RETURNING), que exige ser membro — mas o
-- membro só é criado depois. Galinha-e-ovo de RLS.
--
-- Solução: SECURITY DEFINER cria empresa + membro owner numa transação,
-- sem depender das policies, e devolve o id. Sem privilege escalation: o
-- chamador só vira owner de uma empresa NOVA, criada por ele mesmo.
-- ────────────────────────────────────────────────────────────

create or replace function public.criar_empresa_com_owner(
  p_razao_social text,
  p_nome_fantasia text,
  p_cnpj text,
  p_tipo public.empresa_tipo,
  p_cidade text,
  p_regiao_uf text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usuario_id uuid;
  v_empresa_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if coalesce(btrim(p_razao_social), '') = '' then
    raise exception 'razao_social obrigatória';
  end if;

  -- Garante o registro em public.usuarios (o trigger on_auth_user_created
  -- normalmente já criou; aqui é defensivo/idempotente).
  select id into v_usuario_id
  from public.usuarios
  where auth_uid = auth.uid();

  if v_usuario_id is null then
    insert into public.usuarios (auth_uid, nome, email)
    values (
      auth.uid(),
      coalesce(
        nullif(auth.jwt() -> 'user_metadata' ->> 'nome', ''),
        nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''),
        'Usuário'
      ),
      coalesce(auth.jwt() ->> 'email', '')
    )
    returning id into v_usuario_id;
  end if;

  insert into public.empresas (
    razao_social, nome_fantasia, cnpj, tipo, cidade, regiao_uf, status
  )
  values (
    btrim(p_razao_social),
    nullif(btrim(coalesce(p_nome_fantasia, '')), ''),
    nullif(btrim(coalesce(p_cnpj, '')), ''),
    coalesce(p_tipo, 'comprador'),
    nullif(btrim(coalesce(p_cidade, '')), ''),
    nullif(upper(btrim(coalesce(p_regiao_uf, ''))), '')
  )
  returning id into v_empresa_id;

  insert into public.membros (empresa_id, usuario_id, papel, status)
  values (v_empresa_id, v_usuario_id, 'owner', 'ativo');

  return v_empresa_id;
end;
$$;

revoke all on function public.criar_empresa_com_owner(
  text, text, text, public.empresa_tipo, text, text
) from public, anon;

grant execute on function public.criar_empresa_com_owner(
  text, text, text, public.empresa_tipo, text, text
) to authenticated;
