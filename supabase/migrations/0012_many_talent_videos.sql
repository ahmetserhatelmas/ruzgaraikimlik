-- Bir oyuncuya birden fazla tanıtım videosu ve ses kaydı eklenebilsin.
alter table public.talent_videos drop constraint if exists talent_videos_talent_id_kind_key;
