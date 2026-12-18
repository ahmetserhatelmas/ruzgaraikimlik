-- Çekim listesindeki sıra: fotoğrafta 1–24, videoda 1–24. Eski yüklemeler boş kalır.
alter table public.talent_photos
  add column if not exists shot smallint check (shot between 1 and 24);

create unique index if not exists talent_photos_one_per_shot
  on public.talent_photos (talent_id, shot)
  where shot is not null;

alter table public.talent_videos
  add column if not exists shot smallint check (shot between 1 and 24);

create unique index if not exists talent_videos_one_per_shot
  on public.talent_videos (talent_id, shot)
  where shot is not null and kind = 'video';
