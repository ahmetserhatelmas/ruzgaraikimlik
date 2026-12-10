-- Onaylı firmalar, katalogdaki oyuncunun videosunu izleyebilsin.
drop policy if exists "videos: onaylı firma okur" on public.talent_videos;

create policy "videos: onaylı firma okur" on public.talent_videos
  for select to authenticated using (
    exists (
      select 1
      from public.companies c
      join public.talents t on t.id = talent_videos.talent_id
      where c.id = auth.uid()
        and c.approved
        and t.status = 'active'
    )
  );
