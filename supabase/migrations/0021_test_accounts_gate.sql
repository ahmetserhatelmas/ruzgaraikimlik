-- Test oyuncuları gerçek firma kataloğunda ve satın almada görünmez.

create or replace function public.protect_talent_columns()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := old.status;
    new.contract_signed_at := old.contract_signed_at;
    new.contract_ref := old.contract_ref;
    new.is_test := old.is_test;
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function public.protect_company_test_flag()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.is_test := old.is_test;
  end if;
  return new;
end $$;

drop trigger if exists companies_protect_test on public.companies;
create trigger companies_protect_test
  before update on public.companies
  for each row execute function public.protect_company_test_flag();

drop policy if exists "talents: kendi, admin veya firma (aktif) okur" on public.talents;
create policy "talents: kendi, admin veya firma (aktif) okur" on public.talents
  for select to authenticated using (
    id = auth.uid() or public.is_admin()
    or (status = 'active' and not is_test and public.my_role() = 'company')
  );

drop policy if exists "photos: kendi, admin veya firma okur" on public.talent_photos;
create policy "photos: kendi, admin veya firma okur" on public.talent_photos
  for select to authenticated using (
    talent_id = auth.uid() or public.is_admin()
    or (
      is_active and public.my_role() = 'company'
      and exists (select 1 from public.talents t where t.id = talent_id and t.status = 'active' and not t.is_test)
    )
  );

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
  unit numeric;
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

  select * into t from public.talents where id = ph.talent_id and status = 'active' and not is_test;
  if not found then raise exception 'Bu oyuncu şu anda lisanslamaya açık değil.'; end if;

  select * into c from public.companies where id = auth.uid();
  if not coalesce(c.approved, false) then
    raise exception 'Hesabınızın onaylı olması lazım.';
  end if;
  if coalesce(c.company_name, '') = '' or coalesce(c.tax_number, '') = '' then
    raise exception 'Satın almadan önce firma unvanı ve vergi numaranızı profilinize ekleyin.';
  end if;

  if p_usage = 'figuran' then
    if p_months is distinct from 12 then
      raise exception 'AI figüran lisansı 1 yıllıktır.';
    end if;
    unit := 2000;
    total := 2000;
  else
    mult := case p_months when 3 then 1.0 / 3 when 6 then 1.7 / 3 when 12 then 1 when 24 then 5.0 / 3 end;
    if mult is null then raise exception 'Geçersiz lisans süresi.'; end if;
    unit := ph.price;
    total := round(ph.price * mult * 2, 2);
  end if;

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
    unit, total, t_share, total - t_share,
    t.restrictions, t.restrictions_note, t.display_name,
    c.company_name, c.tax_number, c.tax_office, c.address
  ) returning id into new_id;

  return new_id;
end $$;
