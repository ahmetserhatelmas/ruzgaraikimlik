-- Silinmiş test oyuncularından kalan Pera deneme satışları. Gerçek medya alımı durur.
delete from public.purchases
where id in (
  'f0302a44-4d17-4321-8a6a-3840f6a1881b',
  '6efdbd3d-b3a6-49fb-a67c-85aa4d6388ad',
  'cc18e2ae-794a-4168-b71c-55f030863e20'
)
and id <> 'ebd775ae-57cf-42f2-9b83-fbd50a63e943';
