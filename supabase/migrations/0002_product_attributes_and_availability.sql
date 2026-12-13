-- Store Starter: disponibilidad visible y atributos flexibles por producto.
-- Ejecutar después de 0001_initial_schema.sql.

alter table public.products
  add column if not exists attributes jsonb not null default '{}'::jsonb;

-- Los visitantes deben poder ver productos no disponibles para mostrar su estado.
-- La política anterior ocultaba esos productos por completo.
drop policy if exists "Public can read available products" on public.products;
drop policy if exists "Public can read products and availability" on public.products;
create policy "Public can read products and availability"
on public.products for select
to anon, authenticated
using (true);

-- Opcional: índice para consultas sobre atributos JSONB cuando el catálogo lo necesite.
-- create index if not exists products_attributes_gin_idx on public.products using gin (attributes);
