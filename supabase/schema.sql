-- LPC Manager Pro V1 - schéma Supabase optionnel
-- À coller dans Supabase > SQL Editor > New query > Run

create table if not exists public.lpc_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default 'Autre',
  supplier text,
  barcode text,
  purchase_price numeric default 0,
  sale_price numeric default 0,
  stock numeric default 0,
  min_stock numeric default 0,
  tva numeric default 20,
  created_at timestamptz default now()
);

create table if not exists public.lpc_movements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('sale','purchase','adjustment')),
  product_id uuid references public.lpc_products(id) on delete set null,
  product_name text,
  qty numeric not null default 1,
  unit_cost numeric default 0,
  sale_price numeric default 0,
  total numeric default 0,
  created_at timestamptz default now()
);

alter table public.lpc_products enable row level security;
alter table public.lpc_movements enable row level security;

-- Démo simple : lecture/écriture avec clé publishable.
-- Pour une vraie utilisation multi-utilisateurs, on ajoutera l'authentification.
drop policy if exists "lpc products public demo" on public.lpc_products;
create policy "lpc products public demo" on public.lpc_products for all using (true) with check (true);

drop policy if exists "lpc movements public demo" on public.lpc_movements;
create policy "lpc movements public demo" on public.lpc_movements for all using (true) with check (true);
