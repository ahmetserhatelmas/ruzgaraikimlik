-- Admin'in gördüğü ilk şifre. Oyuncu değiştirince metin silinir, yalnız zaman kalır.

create table public.talent_passwords (
  talent_id uuid primary key references public.profiles (id) on delete cascade,
  initial_password text,
  password_changed_at timestamptz
);

alter table public.talent_passwords enable row level security;

create policy "talent_passwords: admin okur"
  on public.talent_passwords for select
  to authenticated
  using (public.is_admin());

grant select on public.talent_passwords to authenticated;

create or replace function public.note_password_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.encrypted_password is distinct from new.encrypted_password then
    update public.talent_passwords
    set initial_password = null,
        password_changed_at = now()
    where talent_id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_password_changed
  after update of encrypted_password on auth.users
  for each row execute function public.note_password_change();
