-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 5: corrige criar_empresa_com_owner
--
-- Bug: o INSERT em empresas listava 7 colunas (… , status) mas passava
-- apenas 6 valores — faltava o valor de `status` ('ativa').
-- Erro: "INSERT has more target columns than expressions".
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
    nullif(upper(btrim(coalesce(p_regiao_uf, ''))), ''),
    'ativa'
  )
  returning id into v_empresa_id;

  insert into public.membros (empresa_id, usuario_id, papel, status)
  values (v_empresa_id, v_usuario_id, 'owner', 'ativo');

  return v_empresa_id;
end;
$$;
