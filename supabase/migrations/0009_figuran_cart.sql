create table if not exists public.company_carts (
  company_id uuid primary key references public.companies on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.company_carts (company_id) on delete cascade,
  kind text not null check (kind in ('blind', 'picked')),
  talent_id uuid references public.talents on delete cascade,
  photo_id uuid references public.talent_photos on delete set null,
  requested_count int,
  filters jsonb,
  created_at timestamptz not null default now(),
  constraint cart_lines_shape check (
    (kind = 'picked' and talent_id is not null)
    or (kind = 'blind' and talent_id is null and requested_count > 0 and filters is not null)
  )
);

create unique index if not exists cart_lines_one_blind on public.cart_lines (company_id) where kind = 'blind';
create unique index if not exists cart_lines_picked_talent on public.cart_lines (company_id, talent_id) where kind = 'picked';

alter table public.purchases add column if not exists batch_id uuid;
create index if not exists purchases_batch_id on public.purchases (batch_id);

alter table public.company_carts enable row level security;
alter table public.cart_lines enable row level security;

drop policy if exists "cart: kendi" on public.company_carts;
create policy "cart: kendi" on public.company_carts
  for all using (company_id = auth.uid()) with check (company_id = auth.uid());

drop policy if exists "cart lines: kendi" on public.cart_lines;
create policy "cart lines: kendi" on public.cart_lines
  for all using (company_id = auth.uid()) with check (company_id = auth.uid());

grant select, insert, update, delete on public.company_carts to authenticated, service_role;
grant select, insert, update, delete on public.cart_lines to authenticated, service_role;
