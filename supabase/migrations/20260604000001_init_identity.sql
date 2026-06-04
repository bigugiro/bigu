-- ────────────────────────────────────────────────────────────
-- Bigu — Migration inicial: Identidade & organização (3.1)
-- usuarios · empresas · membros · enderecos + RLS multi-tenant
-- ────────────────────────────────────────────────────────────

create extension if not exists "pgcrypto";

-- ─── 1. ENUMs ────────────────────────────────────────────────
do $$ begin
  create type empresa_tipo as enum ('fornecedor', 'comprador', 'ambos');
exception when duplicate_object then null; end $$;

do $$ begin
  create type empresa_status as enum ('rascunho', 'ativa', 'suspensa', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type empresa_plano as enum ('free', 'pro', 'enterprise');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membro_papel as enum ('owner', 'admin', 'comercial', 'financeiro', 'estoque', 'comprador');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membro_status as enum ('convidado', 'ativo', 'suspenso');
exception when duplicate_object then null; end $$;

do $$ begin
  create type endereco_tipo as enum ('fiscal', 'entrega', 'coleta');
exception when duplicate_object then null; end $$;

-- ─── 2. updated_at helper ────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── 3. usuarios ─────────────────────────────────────────────
create table if not exists public.usuarios (
  id uuid primary key default gen_random_uuid(),
  auth_uid uuid not null unique references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  telefone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists usuarios_auth_uid_idx on public.usuarios(auth_uid);

drop trigger if exists set_updated_at on public.usuarios;
create trigger set_updated_at before update on public.usuarios
  for each row execute function public.set_updated_at();

-- ─── 4. empresas ─────────────────────────────────────────────
create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  razao_social text not null,
  nome_fantasia text,
  cnpj text unique,
  tipo empresa_tipo not null default 'comprador',
  regiao_uf char(2),
  cidade text,
  logo_url text,
  status empresa_status not null default 'rascunho',
  plano empresa_plano not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_updated_at on public.empresas;
create trigger set_updated_at before update on public.empresas
  for each row execute function public.set_updated_at();

-- ─── 5. membros ──────────────────────────────────────────────
create table if not exists public.membros (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  papel membro_papel not null default 'owner',
  status membro_status not null default 'ativo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (empresa_id, usuario_id)
);

create index if not exists membros_empresa_idx on public.membros(empresa_id);
create index if not exists membros_usuario_idx on public.membros(usuario_id);

drop trigger if exists set_updated_at on public.membros;
create trigger set_updated_at before update on public.membros
  for each row execute function public.set_updated_at();

-- ─── 6. enderecos ────────────────────────────────────────────
create table if not exists public.enderecos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo endereco_tipo not null,
  cep text not null,
  logradouro text not null,
  numero text,
  complemento text,
  bairro text,
  cidade text not null,
  uf char(2) not null,
  ponto_referencia text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enderecos_empresa_idx on public.enderecos(empresa_id);

drop trigger if exists set_updated_at on public.enderecos;
create trigger set_updated_at before update on public.enderecos
  for each row execute function public.set_updated_at();

-- ─── 7. Helper SECURITY DEFINER ─ "minhas empresas" ─────────
-- Evita recursão de RLS (consultar membros dentro de policy de membros).
create or replace function public.minhas_empresas()
returns setof uuid
language sql
security definer
stable
set search_path = public
as $$
  select m.empresa_id
  from public.membros m
  join public.usuarios u on u.id = m.usuario_id
  where u.auth_uid = auth.uid()
    and m.status = 'ativo';
$$;

revoke all on function public.minhas_empresas() from public;
grant execute on function public.minhas_empresas() to authenticated;

-- ─── 8. Habilita RLS ────────────────────────────────────────
alter table public.usuarios  enable row level security;
alter table public.empresas  enable row level security;
alter table public.membros   enable row level security;
alter table public.enderecos enable row level security;

-- ─── 9. Policies ────────────────────────────────────────────

-- usuarios: cada um lê/edita seu próprio registro
drop policy if exists usuarios_self_select on public.usuarios;
create policy usuarios_self_select on public.usuarios
  for select to authenticated
  using (auth_uid = auth.uid());

drop policy if exists usuarios_self_insert on public.usuarios;
create policy usuarios_self_insert on public.usuarios
  for insert to authenticated
  with check (auth_uid = auth.uid());

drop policy if exists usuarios_self_update on public.usuarios;
create policy usuarios_self_update on public.usuarios
  for update to authenticated
  using (auth_uid = auth.uid())
  with check (auth_uid = auth.uid());

-- empresas: leitura por membros; insert livre (autenticado cria a própria);
-- update apenas owner/admin
drop policy if exists empresas_select_by_member on public.empresas;
create policy empresas_select_by_member on public.empresas
  for select to authenticated
  using (id in (select public.minhas_empresas()));

drop policy if exists empresas_insert_authenticated on public.empresas;
create policy empresas_insert_authenticated on public.empresas
  for insert to authenticated
  with check (true);

drop policy if exists empresas_update_admin on public.empresas;
create policy empresas_update_admin on public.empresas
  for update to authenticated
  using (
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = empresas.id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  );

-- membros: usuário vê os membros das empresas a que pertence;
-- só owner/admin gerencia membros.
drop policy if exists membros_select_same_empresa on public.membros;
create policy membros_select_same_empresa on public.membros
  for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists membros_insert_self_owner on public.membros;
create policy membros_insert_self_owner on public.membros
  for insert to authenticated
  with check (
    -- primeiro membro de empresa nova: usuário insere a si mesmo como owner
    (papel = 'owner' and usuario_id in (
      select id from public.usuarios where auth_uid = auth.uid()
    ))
    or
    -- novos membros adicionados por owner/admin
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = membros.empresa_id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  );

drop policy if exists membros_update_admin on public.membros;
create policy membros_update_admin on public.membros
  for update to authenticated
  using (
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = membros.empresa_id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  );

drop policy if exists membros_delete_admin on public.membros;
create policy membros_delete_admin on public.membros
  for delete to authenticated
  using (
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = membros.empresa_id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  );

-- enderecos: ligado a empresa; mesma regra das empresas
drop policy if exists enderecos_select_by_member on public.enderecos;
create policy enderecos_select_by_member on public.enderecos
  for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists enderecos_modify_admin on public.enderecos;
create policy enderecos_modify_admin on public.enderecos
  for all to authenticated
  using (
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = enderecos.empresa_id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  )
  with check (
    exists (
      select 1
      from public.membros m
      join public.usuarios u on u.id = m.usuario_id
      where m.empresa_id = enderecos.empresa_id
        and u.auth_uid = auth.uid()
        and m.papel in ('owner', 'admin')
        and m.status = 'ativo'
    )
  );

-- ─── 10. Auto-provisionar registro public.usuarios no signup ─
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usuarios (auth_uid, nome, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (auth_uid) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
