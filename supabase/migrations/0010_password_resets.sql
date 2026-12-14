create table if not exists public.password_resets (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.password_resets enable row level security;
revoke all on public.password_resets from anon, authenticated;
grant select, insert, update, delete on public.password_resets to service_role;
