-- Yeni hesapların dosya numarası: A-1000 … A-10000, sonra B-1000 … Z-10000.

create table public.file_number_seq (
  id int primary key default 1 check (id = 1),
  letter text not null default 'A' check (letter ~ '^[A-Z]$'),
  n int not null default 1000 check (n >= 1000)
);

insert into public.file_number_seq (id, letter, n) values (1, 'A', 1000);

alter table public.file_number_seq enable row level security;

create or replace function public.next_file_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  current_letter text;
  current_n int;
  issued text;
begin
  select letter, n into current_letter, current_n
  from public.file_number_seq
  where id = 1
  for update;

  if current_letter is null or current_n > 10000 then
    raise exception 'Dosya numaraları tükendi.';
  end if;

  issued := current_letter || '-' || current_n::text;

  if current_n < 10000 then
    update public.file_number_seq set n = current_n + 1 where id = 1;
  elsif current_letter < 'Z' then
    update public.file_number_seq
    set letter = chr(ascii(current_letter) + 1), n = 1000
    where id = 1;
  else
    update public.file_number_seq set n = 10001 where id = 1;
  end if;

  return issued;
end $$;

revoke all on function public.next_file_number() from public, anon, authenticated;
grant execute on function public.next_file_number() to service_role;
