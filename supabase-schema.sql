-- Ejecuta este archivo en Supabase SQL Editor.
-- Luego crea tu usuario en Authentication > Users y agrega su email al INSERT final.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default '',
  price numeric(10,2) not null default 0,
  old_price numeric(10,2) not null default 0,
  details jsonb not null default '[]'::jsonb,
  badge text not null default '',
  accent text not null default '#e50914',
  bg1 text not null default '#1a0000',
  bg2 text not null default '#0d0d0d',
  featured boolean not null default false,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.products
add column if not exists category text not null default '';

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.categories enable row level security;

drop policy if exists "admin can read own admin row" on public.admin_users;
create policy "admin can read own admin row"
on public.admin_users
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "public can read active products" on public.products;
create policy "public can read active products"
on public.products
for select
to anon, authenticated
using (active = true);

drop policy if exists "public can read categories" on public.categories;
create policy "public can read categories"
on public.categories
for select
to anon, authenticated
using (true);

drop policy if exists "admins can read all products" on public.products;
create policy "admins can read all products"
on public.products
for select
to authenticated
using (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can insert products" on public.products;
create policy "admins can insert products"
on public.products
for insert
to authenticated
with check (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can update products" on public.products;
create policy "admins can update products"
on public.products
for update
to authenticated
using (exists (
  select 1 from public.admin_users where user_id = auth.uid()
))
with check (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can delete products" on public.products;
create policy "admins can delete products"
on public.products
for delete
to authenticated
using (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can insert categories" on public.categories;
create policy "admins can insert categories"
on public.categories
for insert
to authenticated
with check (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can update categories" on public.categories;
create policy "admins can update categories"
on public.categories
for update
to authenticated
using (exists (
  select 1 from public.admin_users where user_id = auth.uid()
))
with check (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

drop policy if exists "admins can delete categories" on public.categories;
create policy "admins can delete categories"
on public.categories
for delete
to authenticated
using (exists (
  select 1 from public.admin_users where user_id = auth.uid()
));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can read product images" on storage.objects;
create policy "public can read product images"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "admins can upload product images" on storage.objects;
create policy "admins can upload product images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where user_id = auth.uid())
);

drop policy if exists "admins can update product images" on storage.objects;
create policy "admins can update product images"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where user_id = auth.uid())
);

drop policy if exists "admins can delete product images" on storage.objects;
create policy "admins can delete product images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'product-images'
  and exists (select 1 from public.admin_users where user_id = auth.uid())
);

-- Despues de crear tu usuario admin en Authentication > Users,
-- reemplaza el email y ejecuta esta linea:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'TU_EMAIL_ADMIN@correo.com'
-- on conflict (user_id) do nothing;
