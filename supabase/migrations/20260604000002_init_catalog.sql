-- ────────────────────────────────────────────────────────────
-- Bigu — Migration 2: Catálogo & estoque (3.2 do doc)
-- categorias · colecoes · produtos · produto_midias · grades
-- estoque · estoque_mov · inventarios · inventario_itens
-- ────────────────────────────────────────────────────────────

-- ─── ENUMs ───────────────────────────────────────────────────
do $$ begin
  create type produto_status as enum ('rascunho', 'ativo', 'inativo', 'arquivado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type produto_genero as enum ('feminino', 'masculino', 'unissex', 'infantil');
exception when duplicate_object then null; end $$;

do $$ begin
  create type midia_tipo as enum ('foto', 'video');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estoque_mov_tipo as enum ('entrada', 'saida', 'ajuste', 'reserva', 'liberacao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type inventario_status as enum ('aberto', 'em_contagem', 'fechado', 'cancelado');
exception when duplicate_object then null; end $$;

-- ─── categorias (árvore global) ──────────────────────────────
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  parent_id uuid references public.categorias(id) on delete set null,
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categorias_parent_idx on public.categorias(parent_id);

drop trigger if exists set_updated_at on public.categorias;
create trigger set_updated_at before update on public.categorias
  for each row execute function public.set_updated_at();

-- ─── colecoes (por empresa) ──────────────────────────────────
create table if not exists public.colecoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  estacao text,
  ano int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists colecoes_empresa_idx on public.colecoes(empresa_id);

drop trigger if exists set_updated_at on public.colecoes;
create trigger set_updated_at before update on public.colecoes
  for each row execute function public.set_updated_at();

-- ─── produtos ────────────────────────────────────────────────
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  sku text not null,
  titulo text not null,
  descricao text,
  categoria_id uuid references public.categorias(id),
  colecao_id uuid references public.colecoes(id) on delete set null,
  genero produto_genero,
  composicao text,
  peso_g int,
  status produto_status not null default 'rascunho',
  preco_custo numeric(12,2),
  preco_tabela numeric(12,2),
  data_lancamento date,
  data_ultimo_giro date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (empresa_id, sku)
);
create index if not exists produtos_empresa_idx on public.produtos(empresa_id);
create index if not exists produtos_status_idx on public.produtos(status);
create index if not exists produtos_categoria_idx on public.produtos(categoria_id);

drop trigger if exists set_updated_at on public.produtos;
create trigger set_updated_at before update on public.produtos
  for each row execute function public.set_updated_at();

-- ─── produto_midias ──────────────────────────────────────────
create table if not exists public.produto_midias (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos(id) on delete cascade,
  tipo midia_tipo not null default 'foto',
  url text not null,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists produto_midias_produto_idx on public.produto_midias(produto_id);

-- ─── grades (SKU filho: cor + tamanho) ──────────────────────
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  produto_id uuid not null references public.produtos(id) on delete cascade,
  cor text,
  tamanho text,
  codigo_barras text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (produto_id, cor, tamanho)
);
create index if not exists grades_produto_idx on public.grades(produto_id);
create index if not exists grades_barras_idx on public.grades(codigo_barras) where codigo_barras is not null;

drop trigger if exists set_updated_at on public.grades;
create trigger set_updated_at before update on public.grades
  for each row execute function public.set_updated_at();

-- ─── estoque ─────────────────────────────────────────────────
create table if not exists public.estoque (
  id uuid primary key default gen_random_uuid(),
  grade_id uuid not null references public.grades(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  saldo int not null default 0,
  reservado int not null default 0,
  deposito text not null default 'principal',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (grade_id, empresa_id, deposito),
  check (saldo >= 0),
  check (reservado >= 0)
);
create index if not exists estoque_empresa_idx on public.estoque(empresa_id);
create index if not exists estoque_grade_idx on public.estoque(grade_id);

drop trigger if exists set_updated_at on public.estoque;
create trigger set_updated_at before update on public.estoque
  for each row execute function public.set_updated_at();

-- ─── estoque_mov ─────────────────────────────────────────────
create table if not exists public.estoque_mov (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  grade_id uuid not null references public.grades(id) on delete cascade,
  tipo estoque_mov_tipo not null,
  qtd int not null,
  motivo text,
  ref_pedido uuid,
  created_at timestamptz not null default now(),
  check (qtd > 0)
);
create index if not exists estoque_mov_empresa_idx on public.estoque_mov(empresa_id);
create index if not exists estoque_mov_grade_idx on public.estoque_mov(grade_id);
create index if not exists estoque_mov_created_idx on public.estoque_mov(created_at desc);

-- ─── inventarios + itens ────────────────────────────────────
create table if not exists public.inventarios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  data date not null default current_date,
  status inventario_status not null default 'aberto',
  observacao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists inventarios_empresa_idx on public.inventarios(empresa_id);

drop trigger if exists set_updated_at on public.inventarios;
create trigger set_updated_at before update on public.inventarios
  for each row execute function public.set_updated_at();

create table if not exists public.inventario_itens (
  id uuid primary key default gen_random_uuid(),
  inventario_id uuid not null references public.inventarios(id) on delete cascade,
  grade_id uuid not null references public.grades(id) on delete cascade,
  saldo_sistema int not null,
  saldo_contado int,
  created_at timestamptz not null default now()
);
create index if not exists inventario_itens_inv_idx on public.inventario_itens(inventario_id);

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.categorias        enable row level security;
alter table public.colecoes          enable row level security;
alter table public.produtos          enable row level security;
alter table public.produto_midias    enable row level security;
alter table public.grades            enable row level security;
alter table public.estoque           enable row level security;
alter table public.estoque_mov       enable row level security;
alter table public.inventarios       enable row level security;
alter table public.inventario_itens  enable row level security;

-- categorias: leitura aberta (autenticados); escrita só por admin do sistema (placeholder: ninguém via RLS, gerenciado por service_role).
drop policy if exists categorias_select_all on public.categorias;
create policy categorias_select_all on public.categorias
  for select to authenticated using (true);

-- helper: o user é admin/owner desta empresa?
create or replace function public.eh_admin_empresa(p_empresa uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.membros m
    join public.usuarios u on u.id = m.usuario_id
    where m.empresa_id = p_empresa
      and u.auth_uid = auth.uid()
      and m.status = 'ativo'
      and m.papel in ('owner', 'admin', 'estoque', 'comercial')
  );
$$;
revoke all on function public.eh_admin_empresa(uuid) from public;
grant execute on function public.eh_admin_empresa(uuid) to authenticated;

-- macro de policies "ler se membro, escrever se admin/comercial/estoque"
-- colecoes
drop policy if exists colecoes_select on public.colecoes;
create policy colecoes_select on public.colecoes for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
drop policy if exists colecoes_modify on public.colecoes;
create policy colecoes_modify on public.colecoes for all to authenticated
  using (public.eh_admin_empresa(empresa_id))
  with check (public.eh_admin_empresa(empresa_id));

-- produtos
drop policy if exists produtos_select on public.produtos;
create policy produtos_select on public.produtos for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
drop policy if exists produtos_modify on public.produtos;
create policy produtos_modify on public.produtos for all to authenticated
  using (public.eh_admin_empresa(empresa_id))
  with check (public.eh_admin_empresa(empresa_id));

-- produto_midias (via produto)
drop policy if exists midias_select on public.produto_midias;
create policy midias_select on public.produto_midias for select to authenticated
  using (
    exists (
      select 1 from public.produtos p
      where p.id = produto_midias.produto_id
        and p.empresa_id in (select public.minhas_empresas())
    )
  );
drop policy if exists midias_modify on public.produto_midias;
create policy midias_modify on public.produto_midias for all to authenticated
  using (
    exists (
      select 1 from public.produtos p
      where p.id = produto_midias.produto_id
        and public.eh_admin_empresa(p.empresa_id)
    )
  )
  with check (
    exists (
      select 1 from public.produtos p
      where p.id = produto_midias.produto_id
        and public.eh_admin_empresa(p.empresa_id)
    )
  );

-- grades (via produto)
drop policy if exists grades_select on public.grades;
create policy grades_select on public.grades for select to authenticated
  using (
    exists (
      select 1 from public.produtos p
      where p.id = grades.produto_id
        and p.empresa_id in (select public.minhas_empresas())
    )
  );
drop policy if exists grades_modify on public.grades;
create policy grades_modify on public.grades for all to authenticated
  using (
    exists (
      select 1 from public.produtos p
      where p.id = grades.produto_id
        and public.eh_admin_empresa(p.empresa_id)
    )
  )
  with check (
    exists (
      select 1 from public.produtos p
      where p.id = grades.produto_id
        and public.eh_admin_empresa(p.empresa_id)
    )
  );

-- estoque
drop policy if exists estoque_select on public.estoque;
create policy estoque_select on public.estoque for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
drop policy if exists estoque_modify on public.estoque;
create policy estoque_modify on public.estoque for all to authenticated
  using (public.eh_admin_empresa(empresa_id))
  with check (public.eh_admin_empresa(empresa_id));

-- estoque_mov
drop policy if exists estoque_mov_select on public.estoque_mov;
create policy estoque_mov_select on public.estoque_mov for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
drop policy if exists estoque_mov_insert on public.estoque_mov;
create policy estoque_mov_insert on public.estoque_mov for insert to authenticated
  with check (public.eh_admin_empresa(empresa_id));

-- inventarios
drop policy if exists inventarios_select on public.inventarios;
create policy inventarios_select on public.inventarios for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
drop policy if exists inventarios_modify on public.inventarios;
create policy inventarios_modify on public.inventarios for all to authenticated
  using (public.eh_admin_empresa(empresa_id))
  with check (public.eh_admin_empresa(empresa_id));

-- inventario_itens (via inventario)
drop policy if exists inventario_itens_select on public.inventario_itens;
create policy inventario_itens_select on public.inventario_itens for select to authenticated
  using (
    exists (
      select 1 from public.inventarios i
      where i.id = inventario_itens.inventario_id
        and i.empresa_id in (select public.minhas_empresas())
    )
  );
drop policy if exists inventario_itens_modify on public.inventario_itens;
create policy inventario_itens_modify on public.inventario_itens for all to authenticated
  using (
    exists (
      select 1 from public.inventarios i
      where i.id = inventario_itens.inventario_id
        and public.eh_admin_empresa(i.empresa_id)
    )
  )
  with check (
    exists (
      select 1 from public.inventarios i
      where i.id = inventario_itens.inventario_id
        and public.eh_admin_empresa(i.empresa_id)
    )
  );

-- ─── Seed inicial de categorias (top-level moda) ───────────
insert into public.categorias (nome, slug, ordem) values
  ('Feminino',  'feminino',  10),
  ('Masculino', 'masculino', 20),
  ('Infantil',  'infantil',  30),
  ('Acessórios','acessorios',40),
  ('Calçados',  'calcados',  50)
on conflict (slug) do nothing;
