-- Demo ve deneme hesapları gerçek oyunculardan ve firmalardan ayrılır.
alter table public.talents add column if not exists is_test boolean not null default false;
alter table public.companies add column if not exists is_test boolean not null default false;

update public.talents set is_test = true
where id in (select id from public.profiles where email ilike '%@demo.ruzgarajans.com')
   or id in (select id from public.profiles where email ilike 'test21@%' or email ilike '%@test2.com' or email ilike 'test@gmail.com')
   or display_name in ('test', 'Serhat Test', 'Ahmet Serhat Elmas Test');

update public.companies set is_test = true
where id in (select id from public.profiles where email ilike '%@demo.ruzgarajans.com')
   or company_name = 'Deneme Yapım';
