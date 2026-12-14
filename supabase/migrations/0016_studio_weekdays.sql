-- Hangi haftanın günlerine yeni çekim saati açılacağı.

create table public.studio_weekdays (
  weekday smallint primary key check (weekday between 1 and 7),
  is_open boolean not null
);

insert into public.studio_weekdays (weekday, is_open) values
  (1, true),
  (2, true),
  (3, true),
  (4, true),
  (5, true),
  (6, false),
  (7, false);

alter table public.studio_weekdays enable row level security;

create policy "studio_weekdays: admin yönetir" on public.studio_weekdays
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
