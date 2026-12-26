-- BJK-2026-0001 test hesabı olarak ayrılır. Hesap silinmez.
update public.talents
set is_test = true
where id = '8d499dbd-43fe-40e7-afe6-88440f1b2526'
  and contract_ref = 'BJK-2026-0001';
