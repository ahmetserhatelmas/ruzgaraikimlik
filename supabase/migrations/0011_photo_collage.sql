-- Birden fazla çekim varsa otomatik üretilen tek kare.
alter table public.talent_photos
  add column if not exists is_collage boolean not null default false;

create unique index if not exists talent_photos_one_collage
  on public.talent_photos (talent_id)
  where is_collage;
