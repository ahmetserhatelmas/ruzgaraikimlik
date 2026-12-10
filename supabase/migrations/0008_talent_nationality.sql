alter table public.talents
  add column if not exists nationality text not null default 'Türkiye';
