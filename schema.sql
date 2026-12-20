-- Run once in Supabase -> SQL Editor. WARNING: this deletes any old test data in these tables.
drop table if exists entries, menu_items, offices, shops, admins cascade;
drop function if exists is_owner(uuid); drop function if exists is_admin();

create table admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table shops(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_email text,
  slug text unique not null,
  name text not null,
  wa_number text not null,
  upi_id text
);
create table offices(
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  name text not null, unique(shop_id,name)
);
create table menu_items(
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  emoji text default '☕', name text not null, price numeric not null,
  active boolean default true, sort int default 0
);
-- amount: positive = udhaar (customer owes), negative = payment received
create table entries(
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  customer text not null, office text, amount numeric not null, note text,
  source text not null default 'owner',
  status text not null default 'approved',   -- pending / approved / rejected
  created_at timestamptz not null default now()
);
create index on entries(shop_id,created_at);

create function is_admin() returns boolean language sql security definer stable
as $$ select exists(select 1 from admins where user_id=auth.uid()) $$;
create function is_owner(s uuid) returns boolean language sql security definer stable
as $$ select exists(select 1 from shops where id=s and owner_id=auth.uid()) $$;

alter table admins enable row level security;
alter table shops enable row level security;
alter table offices enable row level security;
alter table menu_items enable row level security;
alter table entries enable row level security;

create policy "see self admin" on admins for select using (user_id=auth.uid());
-- customers (not logged in) can read shop info, menu and offices
create policy "read shops" on shops for select using (true);
create policy "read offices" on offices for select using (true);
create policy "read menu" on menu_items for select using (true);
-- admin manages everything about shops; owner may edit only his own shop
create policy "admin shops" on shops for all using (is_admin()) with check (is_admin());
create policy "owner shops" on shops for update using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "manage offices" on offices for all using (is_owner(shop_id) or is_admin()) with check (is_owner(shop_id) or is_admin());
create policy "manage menu" on menu_items for all using (is_owner(shop_id) or is_admin()) with check (is_owner(shop_id) or is_admin());
-- customers can ONLY add a pending order; only the shop's owner reads and manages entries
create policy "customer order" on entries for insert to anon, authenticated
  with check (source='customer' and status='pending' and amount>0 and length(customer)<=80);
create policy "owner entries" on entries for all using (is_owner(shop_id)) with check (is_owner(shop_id));

alter publication supabase_realtime add table entries;

-- Make your main account the admin (user must already exist in Authentication -> Users)
insert into admins(user_id) select id from auth.users where email='krishnabokefod@gmail.com';
