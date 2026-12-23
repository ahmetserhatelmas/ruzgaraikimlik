-- Yabancı numaralar da randevu alabilsin. src/lib/phone.ts ile aynı kural.
create or replace function public.phone_key(p text)
returns text
language plpgsql immutable
as $$
declare
  raw text := trim(coalesce(p, ''));
  d text := regexp_replace(raw, '\D', '', 'g');
  intl boolean;
begin
  intl := left(raw, 1) = '+' or left(d, 2) = '00';
  if left(d, 2) = '00' then d := substr(d, 3); end if;
  if intl and left(d, 2) <> '90' then
    return case when length(d) between 8 and 15 then d end;
  end if;
  if length(d) = 12 and left(d, 2) = '90' then d := substr(d, 3); end if;
  if length(d) = 11 and left(d, 1) = '0' then d := substr(d, 2); end if;
  return case when length(d) = 10 then d end;
end $$;

create or replace function public.book_appointment(
  p_slot uuid,
  p_name text,
  p_phone text,
  p_email text
)
returns timestamptz
language plpgsql security definer set search_path = public
as $$
declare
  slot_start timestamptz;
  clean_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  key text := public.phone_key(p_phone);
begin
  if length(trim(coalesce(p_name, ''))) < 3 then
    raise exception 'Ad soyad girin.';
  end if;
  if key is null then
    raise exception 'Geçerli bir telefon girin. Yabancı numara için başına + ve ülke kodunu yazın.';
  end if;
  if clean_email is not null and clean_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Geçerli bir e-posta girin.';
  end if;

  select starts_at into slot_start
  from public.appointment_slots
  where id = p_slot and starts_at > now()
  for update;
  if not found then
    raise exception 'Bu saat artık uygun değil.';
  end if;

  if exists (
    select 1 from public.applications
    where slot_id = p_slot and status <> 'cancelled'
  ) then
    raise exception 'Bu saat az önce doldu. Başka bir saat seçin.';
  end if;

  if clean_email is not null and exists (
    select 1 from public.applications
    where lower(email) = clean_email and status <> 'cancelled'
  ) then
    raise exception 'Bu e-posta ile zaten bir randevunuz var.';
  end if;

  if exists (
    select 1 from public.applications
    where public.phone_key(phone) = key and status <> 'cancelled'
  ) then
    raise exception 'Bu telefon ile zaten bir randevunuz var.';
  end if;

  insert into public.applications (slot_id, full_name, phone, email)
  values (p_slot, trim(p_name), trim(p_phone), clean_email);

  return slot_start;
end $$;
