-- Store Starter: ejecutar en el SQL Editor de un proyecto Supabase nuevo.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('admin', 'customer')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text not null default '',
  price numeric(12,2) not null default 0 check (price >= 0),
  category_id uuid references public.categories(id) on delete set null,
  image_key text,
  available boolean not null default true,
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_available_idx on public.products(available);
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_created_idx on public.products(created_at desc);

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;

-- Cada usuario solo puede leer su propio perfil. No se permite modificar roles desde el cliente.
create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

-- Categorías visibles públicamente; escritura solo por administrador.
create policy "Public can read categories"
on public.categories for select
to anon, authenticated
using (true);

create policy "Admins manage categories"
on public.categories for all
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
)
with check (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

-- Visitantes pueden ver productos disponibles y no disponibles para consultar su estado.
-- La disponibilidad se comunica en la interfaz; no se ocultan los productos.
create policy "Public can read products and availability"
on public.products for select
to anon, authenticated
using (true);

create policy "Admins insert products"
on public.products for insert
to authenticated
with check (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

create policy "Admins update products"
on public.products for update
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
)
with check (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

create policy "Admins delete products"
on public.products for delete
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin')
);

-- Los permisos SQL deben complementar RLS.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.products to authenticated;
grant select on public.profiles to anon, authenticated;

-- Datos de ejemplo: quitar o editar para cada negocio.
insert into public.categories (name, slug, sort_order) values
  ('Destacados', 'destacados', 1),
  ('Novedades', 'novedades', 2)
on conflict (slug) do nothing;
