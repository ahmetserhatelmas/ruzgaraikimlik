-- Oyuncu tanıtım videosu ve ses videosu. Dosyanın kendisi Cloudflare Stream'dedir.
create table if not exists public.talent_videos (
  id uuid primary key default gen_random_uuid(),
  talent_id uuid not null references public.talents (id) on delete cascade,
  kind text not null check (kind in ('video', 'voice')),
  stream_uid text not null,
  created_at timestamptz not null default now(),
  unique (talent_id, kind)
);

alter table public.talent_videos enable row level security;

drop policy if exists "videos: kendi veya admin okur" on public.talent_videos;
drop policy if exists "videos: admin ekler" on public.talent_videos;
drop policy if exists "videos: admin günceller" on public.talent_videos;
drop policy if exists "videos: admin siler" on public.talent_videos;

create policy "videos: kendi veya admin okur" on public.talent_videos
  for select to authenticated using (talent_id = auth.uid() or public.is_admin());
create policy "videos: admin ekler" on public.talent_videos
  for insert to authenticated with check (public.is_admin());
create policy "videos: admin günceller" on public.talent_videos
  for update to authenticated using (public.is_admin());
create policy "videos: admin siler" on public.talent_videos
  for delete to authenticated using (public.is_admin());
