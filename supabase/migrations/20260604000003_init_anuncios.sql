-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 3: Anúncios (3.3 do doc)
-- anuncios · anuncio_grades · favoritos
-- ────────────────────────────────────────────────────────────

do $$ begin
  create type anuncio_tipo as enum ('avulsa', 'kit', 'lote', 'combo');
exception when duplicate_object then null; end $$;

do $$ begin
  create type anuncio_status as enum ('rascunho', 'ativo', 'pausado', 'esgotado', 'arquivado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type anuncio_motivo as enum ('ponta_grade', 'sobra_colecao', 'excesso', 'devolucao', 'lancamento');
exception when duplicate_object then null; end $$;

create table if not exists public.anuncios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  tipo anuncio_tipo not null default 'avulsa',
  titulo text not null,
  descricao text,
  preco numeric(12,2) not null check (preco >= 0),
  desconto_pct numeric(5,2) check (desconto_pct between 0 and 100),
  qtd_minima int not null default 1 check (qtd_minima > 0),
  qtd_disponivel int not null default 0 check (qtd_disponivel >= 0),
  motivo anuncio_motivo,
  status anuncio_status not null default 'rascunho',
  destaque boolean not null default false,
  capa_url text,
  publicado_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists anuncios_empresa_idx on public.anuncios(empresa_id);
create index if not exists anuncios_status_idx on public.anuncios(status);
create index if not exists anuncios_produto_idx on public.anuncios(produto_id);

drop trigger if exists set_updated_at on public.anuncios;
create trigger set_updated_at before update on public.anuncios
  for each row execute function public.set_updated_at();

create table if not exists public.anuncio_grades (
  id uuid primary key default gen_random_uuid(),
  anuncio_id uuid not null references public.anuncios(id) on delete cascade,
  grade_id uuid not null references public.grades(id) on delete cascade,
  qtd int not null default 1 check (qtd > 0),
  created_at timestamptz not null default now(),
  unique (anuncio_id, grade_id)
);
create index if not exists anuncio_grades_anuncio_idx on public.anuncio_grades(anuncio_id);

create table if not exists public.favoritos (
  id uuid primary key default gen_random_uuid(),
  comprador_empresa_id uuid not null references public.empresas(id) on delete cascade,
  anuncio_id uuid not null references public.anuncios(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comprador_empresa_id, anuncio_id)
);

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.anuncios       enable row level security;
alter table public.anuncio_grades enable row level security;
alter table public.favoritos      enable row level security;

-- anuncios: fornecedor lê e gerencia os próprios; ativos são públicos para autenticados
drop policy if exists anuncios_select_proprios on public.anuncios;
create policy anuncios_select_proprios on public.anuncios for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));

drop policy if exists anuncios_select_ativos on public.anuncios;
create policy anuncios_select_ativos on public.anuncios for select to authenticated
  using (status = 'ativo');

drop policy if exists anuncios_modify on public.anuncios;
create policy anuncios_modify on public.anuncios for all to authenticated
  using (public.eh_admin_empresa(empresa_id))
  with check (public.eh_admin_empresa(empresa_id));

-- anuncio_grades (via anuncio)
drop policy if exists anuncio_grades_select on public.anuncio_grades;
create policy anuncio_grades_select on public.anuncio_grades for select to authenticated
  using (
    exists (
      select 1 from public.anuncios a
      where a.id = anuncio_grades.anuncio_id
        and (
          a.empresa_id in (select public.minhas_empresas())
          or a.status = 'ativo'
        )
    )
  );
drop policy if exists anuncio_grades_modify on public.anuncio_grades;
create policy anuncio_grades_modify on public.anuncio_grades for all to authenticated
  using (
    exists (
      select 1 from public.anuncios a
      where a.id = anuncio_grades.anuncio_id
        and public.eh_admin_empresa(a.empresa_id)
    )
  )
  with check (
    exists (
      select 1 from public.anuncios a
      where a.id = anuncio_grades.anuncio_id
        and public.eh_admin_empresa(a.empresa_id)
    )
  );

-- favoritos: só do comprador
drop policy if exists favoritos_select_proprio on public.favoritos;
create policy favoritos_select_proprio on public.favoritos for select to authenticated
  using (comprador_empresa_id in (select public.minhas_empresas()));

drop policy if exists favoritos_modify_proprio on public.favoritos;
create policy favoritos_modify_proprio on public.favoritos for all to authenticated
  using (comprador_empresa_id in (select public.minhas_empresas()))
  with check (comprador_empresa_id in (select public.minhas_empresas()));

-- ─── View pública: catálogo de anúncios ativos ───────────────
create or replace view public.anuncios_publicos as
  select
    a.id,
    a.empresa_id,
    a.produto_id,
    a.tipo,
    a.titulo,
    a.descricao,
    a.preco,
    a.desconto_pct,
    a.qtd_minima,
    a.qtd_disponivel,
    a.motivo,
    a.destaque,
    a.capa_url,
    a.publicado_em,
    e.nome_fantasia as fornecedor_nome,
    e.cidade as fornecedor_cidade,
    e.regiao_uf as fornecedor_uf
  from public.anuncios a
  join public.empresas e on e.id = a.empresa_id
  where a.status = 'ativo' and e.status = 'ativa';

grant select on public.anuncios_publicos to anon, authenticated;
