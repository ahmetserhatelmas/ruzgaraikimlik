-- Video ve ses paketi: sabit 5.000 TL, 1 yıl. İndirme hakkı satın alan firmaya aittir.

alter table public.purchases
  add column if not exists includes_media boolean not null default false;

drop function if exists public.purchase_photo(uuid, public.usage_type, integer, text);

create function public.purchase_photo(
  p_photo_id uuid,
  p_usage public.usage_type,
  p_months int,
  p_project text,
  p_with_media boolean default false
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

  select * into t from public.talents where id = ph.talent_id and status = 'active';
  if not found then raise exception 'Bu oyuncu şu anda lisanslamaya açık değil.'; end if;

  select * into c from public.companies where id = auth.uid();
  if not coalesce(c.approved, false) then
    raise exception 'Hesabınızın onaylı olması lazım.';
  end if;
  if coalesce(c.company_name, '') = '' or coalesce(c.tax_number, '') = '' then
    raise exception 'Satın almadan önce firma unvanı ve vergi numaranızı profilinize ekleyin.';
  end if;

  if p_with_media then
    if p_months is distinct from 12 then
      raise exception 'Video ve ses lisansı 1 yıllıktır.';
    end if;
    if not exists (select 1 from public.talent_videos where talent_id = t.id and kind = 'video')
      or not exists (select 1 from public.talent_videos where talent_id = t.id and kind = 'voice') then
      raise exception 'Bu oyuncunun videosu ve ses dosyası henüz yok.';
    end if;
    unit := 5000;
    total := 5000;
  elsif p_usage = 'figuran' then
    if p_months is distinct from 12 then
      raise exception 'AI figüran lisansı 1 yıllıktır.';
    end if;
    unit := 2000;
    total := 2000;
  else
    mult := case p_months when 3 then 1 when 6 then 1.7 when 12 then 3 when 24 then 5 end;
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
    company_name, company_tax_number, company_tax_office, company_address,
    includes_media
  ) values (
    'RZG-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(md5(random()::text), 1, 6)),
    c.id, t.id, ph.id, ph.storage_path,
    p_usage, p_months, trim(p_project), now(), now() + make_interval(months => p_months),
    unit, total, t_share, total - t_share,
    t.restrictions, t.restrictions_note, t.display_name,
    c.company_name, c.tax_number, c.tax_office, c.address,
    p_with_media
  ) returning id into new_id;

  return new_id;
end $$;

revoke execute on function public.purchase_photo(uuid, public.usage_type, integer, text, boolean) from public, anon;
grant execute on function public.purchase_photo(uuid, public.usage_type, integer, text, boolean) to authenticated;

notify pgrst, 'reload schema';
