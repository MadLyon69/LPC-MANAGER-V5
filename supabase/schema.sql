create extension if not exists pgcrypto;

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  supplier text,
  barcode text,
  buy_price numeric default 0,
  sell_price numeric default 0,
  stock integer default 0,
  min_stock integer default 0,
  created_at timestamptz default now()
);

create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete set null,
  product_name text,
  qty integer not null default 0,
  unit_price numeric default 0,
  total numeric default 0,
  created_at timestamptz default now()
);

create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete set null,
  product_name text,
  qty integer not null default 0,
  unit_price numeric default 0,
  total numeric default 0,
  margin numeric default 0,
  created_at timestamptz default now()
);

alter table products enable row level security;
alter table purchases enable row level security;
alter table sales enable row level security;

create policy "Public read products" on products for select using (true);
create policy "Public insert products" on products for insert with check (true);
create policy "Public update products" on products for update using (true);
create policy "Public delete products" on products for delete using (true);

create policy "Public read purchases" on purchases for select using (true);
create policy "Public insert purchases" on purchases for insert with check (true);

create policy "Public read sales" on sales for select using (true);
create policy "Public insert sales" on sales for insert with check (true);
