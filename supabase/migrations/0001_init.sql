-- Rüzgar AI Kimlik — veritabanı şeması
-- Supabase SQL Editor'de tek seferde çalıştırın.

-- ───────────────────────── Tipler ─────────────────────────
create type public.user_role as enum ('talent', 'company', 'admin');
create type public.talent_status as enum ('pending', 'active', 'passive');
create type public.usage_type as enum ('figuran', 'oyuncu');

-- ───────────────────────── Tablolar ─────────────────────────

-- Gizli kişisel bilgiler: sadece sahibi ve admin görür.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null,
  full_name text not null default '',
  email text,
  phone text,
  iban text,
  created_at timestamptz not null default now()
);

-- Oyuncunun firmalara açık vitrin bilgileri.
create table public.talents (
  id uuid primary key references public.profiles on delete cascade,
  display_name text not null default '',
  bio text,
  city text default 'İstanbul',
  gender text check (gender in ('kadin', 'erkek', 'diger')),
  birth_year int check (birth_year between 1920 and 2020),
  height_cm int check (height_cm between 50 and 250),
  appearance_tags text[] not null default '{}',
  restrictions text[] not null default '{}',
  restrictions_note text,
  status public.talent_status not null default 'pending',
  contract_signed_at timestamptz,
  contract_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.companies (
  id uuid primary key references public.profiles on delete cascade,
  company_name text not null default '',
  authorized_person text,
  tax_office text,
  tax_number text,
  address text,
  website text,
  created_at timestamptz not null default now()
);

create table public.talent_photos (
  id uuid primary key default gen_random_uuid(),
  talent_id uuid not null references public.talents on delete cascade,
  storage_path text not null,
  title text,
  price numeric(12, 2) not null check (price > 0),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.talent_photos (talent_id);

-- Her satın alma bir lisans sözleşmesidir. Taraf bilgileri ve yasaklar
-- satın alma anında kopyalanır; sonradan yapılan değişiklikler sözleşmeyi etkilemez.
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  contract_no text not null unique,
  company_id uuid references public.companies on delete set null,
  talent_id uuid references public.talents on delete set null,
  photo_id uuid references public.talent_photos on delete set null,
  photo_path text not null,
  usage_type public.usage_type not null,
  duration_months int not null check (duration_months in (3, 6, 12, 24)),
  project_name text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  unit_price numeric(12, 2) not null,
  total_price numeric(12, 2) not null,
  talent_share numeric(12, 2) not null,
  agency_share numeric(12, 2) not null,
  restrictions text[] not null default '{}',
  restrictions_note text,
  talent_name text not null,
  company_name text not null,
  company_tax_number text,
  company_tax_office text,
  company_address text,
  created_at timestamptz not null default now()
);
create index on public.purchases (company_id);
create index on public.purchases (talent_id);

-- ───────────────────────── Yardımcı fonksiyonlar ─────────────────────────
create or replace function public.my_role()
returns public.user_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() = 'admin', false) $$;

-- Yeni kullanıcı kaydında profil + rol tablosu oluşturulur.
-- Admin rolü kayıt formundan verilemez; SQL ile atanır.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  r public.user_role := case when meta->>'role' = 'company' then 'company' else 'talent' end;
begin
  insert into public.profiles (id, role, full_name, email, phone)
  values (new.id, r, coalesce(meta->>'full_name', ''), new.email, meta->>'phone');

  if r = 'company' then
    insert into public.companies (id, company_name, authorized_person, tax_number)
    values (new.id, coalesce(meta->>'company_name', ''), meta->>'full_name', meta->>'tax_number');
  else
    insert into public.talents (id, display_name, city)
    values (new.id, coalesce(meta->>'full_name', ''), coalesce(nullif(meta->>'city', ''), 'İstanbul'));
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Oyuncu kendi durumunu / sözleşme onayını değiştiremez.
create or replace function public.protect_talent_columns()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := old.status;
    new.contract_signed_at := old.contract_signed_at;
    new.contract_ref := old.contract_ref;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger talents_protect
  before update on public.talents
  for each row execute function public.protect_talent_columns();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end $$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ───────────────────────── Satın alma ─────────────────────────
-- Fiyat sunucuda hesaplanır (src/lib/pricing.ts ile aynı katsayılar).
create or replace function public.purchase_photo(
  p_photo_id uuid,
  p_usage public.usage_type,
  p_months int,
  p_project text
)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  ph public.talent_photos;
  t public.talents;
  c public.companies;
  mult numeric;
  total numeric;
  t_share numeric;
  new_id uuid;
begin
  if public.my_role() is distinct from 'company' then
    raise exception 'Sadece firma hesapları satın alma yapabilir.';
  end if;

  if coalesce(trim(p_project), '') = '' then
    raise exception 'Proje adı zorunludur.';
  end if;

  select * into ph from public.talent_photos where id = p_photo_id and is_active;
  if not found then raise exception 'Fotoğraf bulunamadı.'; end if;

  select * into t from public.talents where id = ph.talent_id and status = 'active';
  if not found then raise exception 'Bu oyuncu şu anda lisanslamaya açık değil.'; end if;

  select * into c from public.companies where id = auth.uid();
  if coalesce(c.company_name, '') = '' or coalesce(c.tax_number, '') = '' then
    raise exception 'Satın almadan önce firma unvanı ve vergi numaranızı profilinize ekleyin.';
  end if;

  mult := case p_months when 3 then 1 when 6 then 1.7 when 12 then 3 when 24 then 5 end;
  if mult is null then raise exception 'Geçersiz lisans süresi.'; end if;
  if p_usage = 'oyuncu' then mult := mult * 2; end if;

  total := round(ph.price * mult, 2);
  t_share := round(total * 0.8, 2);

  insert into public.purchases (
    contract_no, company_id, talent_id, photo_id, photo_path,
    usage_type, duration_months, project_name, starts_at, ends_at,
    unit_price, total_price, talent_share, agency_share,
    restrictions, restrictions_note, talent_name,
    company_name, company_tax_number, company_tax_office, company_address
  ) values (
    'RZG-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(md5(random()::text), 1, 6)),
    c.id, t.id, ph.id, ph.storage_path,
    p_usage, p_months, trim(p_project), now(), now() + make_interval(months => p_months),
    ph.price, total, t_share, total - t_share,
    t.restrictions, t.restrictions_note, t.display_name,
    c.company_name, c.tax_number, c.tax_office, c.address
  ) returning id into new_id;

  return new_id;
end $$;

revoke execute on function public.purchase_photo from public, anon;
grant execute on function public.purchase_photo to authenticated;

-- Katalog "en popüler" sıralaması için: sözleşme detaylarını açmadan satış sayısı.
create or replace function public.talent_sales_counts()
returns table (talent_id uuid, sales bigint)
language sql stable security definer set search_path = public
as $$
  select p.talent_id, count(*) from public.purchases p
  where p.talent_id is not null and public.my_role() in ('company', 'admin')
  group by p.talent_id
$$;

revoke execute on function public.talent_sales_counts from public, anon;
grant execute on function public.talent_sales_counts to authenticated;

-- ───────────────────────── RLS ─────────────────────────
alter table public.profiles enable row level security;
alter table public.talents enable row level security;
alter table public.companies enable row level security;
alter table public.talent_photos enable row level security;
alter table public.purchases enable row level security;

create policy "profiles: kendi veya admin okur" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profiles: kendi veya admin günceller" on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_admin());

create policy "talents: kendi, admin veya firma (aktif) okur" on public.talents
  for select to authenticated using (
    id = auth.uid() or public.is_admin()
    or (status = 'active' and public.my_role() = 'company')
  );
create policy "talents: kendi veya admin günceller" on public.talents
  for update to authenticated using (id = auth.uid() or public.is_admin());

create policy "companies: kendi veya admin okur" on public.companies
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "companies: kendi veya admin günceller" on public.companies
  for update to authenticated using (id = auth.uid() or public.is_admin());

create policy "photos: kendi, admin veya firma okur" on public.talent_photos
  for select to authenticated using (
    talent_id = auth.uid() or public.is_admin()
    or (
      is_active and public.my_role() = 'company'
      and exists (select 1 from public.talents t where t.id = talent_id and t.status = 'active')
    )
  );
create policy "photos: admin ekler" on public.talent_photos
  for insert to authenticated with check (public.is_admin());
create policy "photos: admin günceller" on public.talent_photos
  for update to authenticated using (public.is_admin());
create policy "photos: admin siler" on public.talent_photos
  for delete to authenticated using (public.is_admin());

create policy "purchases: taraflar ve admin okur" on public.purchases
  for select to authenticated using (
    company_id = auth.uid() or talent_id = auth.uid() or public.is_admin()
  );

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public)
values ('talent-photos', 'talent-photos', false)
on conflict (id) do nothing;

create policy "talent-photos: okuma" on storage.objects
  for select to authenticated using (
    bucket_id = 'talent-photos' and (
      public.is_admin()
      or public.my_role() = 'company'
      or (storage.foldername(name))[1] = auth.uid()::text
    )
  );
create policy "talent-photos: admin yükler" on storage.objects
  for insert to authenticated with check (bucket_id = 'talent-photos' and public.is_admin());
create policy "talent-photos: admin günceller" on storage.objects
  for update to authenticated using (bucket_id = 'talent-photos' and public.is_admin());
create policy "talent-photos: admin siler" on storage.objects
  for delete to authenticated using (bucket_id = 'talent-photos' and public.is_admin());
