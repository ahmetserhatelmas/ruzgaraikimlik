-- E-postası olmayan oyuncu yalnızca telefonla randevu alabilsin.
alter table public.applications alter column email drop not null;

drop index if exists public.applications_one_active_email;
create unique index if not exists applications_one_active_email
  on public.applications (lower(email)) where status <> 'cancelled' and email is not null;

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
begin
  if length(trim(coalesce(p_name, ''))) < 3 then
    raise exception 'Ad soyad girin.';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Geçerli bir telefon girin.';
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
    where right(regexp_replace(phone, '\D', '', 'g'), 10) = right(regexp_replace(p_phone, '\D', '', 'g'), 10)
      and status <> 'cancelled'
  ) then
    raise exception 'Bu telefon ile zaten bir randevunuz var.';
  end if;

  insert into public.applications (slot_id, full_name, phone, email)
  values (p_slot, trim(p_name), trim(p_phone), clean_email);

  return slot_start;
end $$;
