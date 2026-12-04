-- Oyuncu başvurusu: kişi boş çekim saatlerinden birini seçer.
-- Hesabı kendisi açmaz; admin panelinden e-posta ve şifreyle oluşturulur.

create table if not exists public.appointment_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null unique,
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.appointment_slots on delete restrict,
  full_name text not null,
  phone text not null,
  email text not null,
  status text not null default 'booked' check (status in ('booked', 'account_created', 'cancelled')),
  user_id uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists applications_one_active_slot
  on public.applications (slot_id) where status <> 'cancelled';
create unique index if not exists applications_one_active_email
  on public.applications (lower(email)) where status <> 'cancelled';

alter table public.appointment_slots enable row level security;
alter table public.applications enable row level security;

drop policy if exists "slots: admin yönetir" on public.appointment_slots;
create policy "slots: admin yönetir" on public.appointment_slots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "applications: admin yönetir" on public.applications;
create policy "applications: admin yönetir" on public.applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Ziyaretçi yalnızca boş gelecek saatleri görür ve birini ayırır.
drop function if exists public.open_appointment_slots();
create function public.open_appointment_slots()
returns table (id uuid, starts_at timestamptz, ends_at timestamptz, booked boolean)
language sql stable security definer set search_path = public
as $$
  select s.id, s.starts_at, s.ends_at,
    exists (
      select 1 from public.applications a
      where a.slot_id = s.id and a.status <> 'cancelled'
    ) as booked
  from public.appointment_slots s
  where s.starts_at > now()
  order by s.starts_at
$$;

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
begin
  if length(trim(coalesce(p_name, ''))) < 3 then
    raise exception 'Ad soyad girin.';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 10 then
    raise exception 'Geçerli bir telefon girin.';
  end if;
  if coalesce(p_email, '') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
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

  if exists (
    select 1 from public.applications
    where lower(email) = lower(trim(p_email)) and status <> 'cancelled'
  ) then
    raise exception 'Bu e-posta ile zaten bir randevunuz var.';
  end if;

  insert into public.applications (slot_id, full_name, phone, email)
  values (p_slot, trim(p_name), trim(p_phone), lower(trim(p_email)));

  return slot_start;
end $$;

revoke all on function public.open_appointment_slots() from public;
revoke all on function public.book_appointment(uuid, text, text, text) from public;
grant execute on function public.open_appointment_slots() to anon, authenticated;
grant execute on function public.book_appointment(uuid, text, text, text) to anon, authenticated;

-- İlk takvim: sonraki iş günleri, 10:00–16:30, yarımşar saat (İstanbul). Son saat 17:00'de biter.
insert into public.appointment_slots (starts_at, ends_at)
select gs, gs + interval '30 minutes'
from generate_series(
  (timezone('Europe/Istanbul', now()))::date + 1,
  (timezone('Europe/Istanbul', now()))::date + 21,
  interval '1 day'
) as d
cross join generate_series(0, 13) as n(step)
cross join lateral (
  select ((d::date + time '10:00' + (n.step * interval '30 minutes')) at time zone 'Europe/Istanbul') as gs
) as s
where extract(isodow from d::date) between 1 and 5
  and gs > now()
on conflict (starts_at) do nothing;
