# Rüzgar AI Kimlik

Rüzgar Ajans'ın AI figüran / AI oyuncu lisans platformu. Next.js 16 (App Router) + Supabase (Auth, Postgres, Storage).

## Kurulum

1. [Supabase](https://supabase.com) üzerinde yeni bir proje açın.
2. **SQL Editor**'e `supabase/migrations/0001_init.sql` dosyasının tamamını yapıştırıp çalıştırın.
3. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (canlıda alan adınız)
   - Redirect URLs: `http://localhost:3000/auth/callback`
4. `.env.example` dosyasını `.env.local` olarak kopyalayıp **Project Settings → API** değerlerini girin.
5. `npm install && npm run dev`

### Admin (ajans) hesabı

Kayıt formundan admin olunamaz. Normal bir hesapla kaydolduktan sonra SQL Editor'de:

```sql
update public.profiles set role = 'admin' where email = 'ajans@ornek.com';
```

## Akış

| Rol | Ne yapar |
| --- | --- |
| **Oyuncu** | Online başvurur → Beşiktaş ofisinde çekim + ıslak imza → yasaklarını düzenler, kendisini satın alan firmaları ve %80 kazancını görür, isterse hesabını siler. |
| **Admin** | Başvuruları görür, fotoğrafları yükler ve fiyatlar, ıslak imza tarihini/arşiv no'yu girip oyuncuyu **Aktif** yapar, tüm satışları ve %20 ajans gelirini izler. |
| **Firma** | Kayıt sonrası katalogda fotoğraf, ad ve fiyatı görür. Admin onayından sonra soyad, yasaklar ve satın alma açılır. Sözleşmeler "Satın alınanlar"da durur. |

## Fiyatlandırma

**AI figüran** her fotoğrafta sabit **2.000 TL** ve sabit **1 yıldır**.

- AI oyuncu taban fiyatı = 3 aylık ön plan lisansının birim bedelidir
- Oyuncu süre katsayısı: 3 ay ×1 · 6 ay ×1,7 · 12 ay ×3 · 24 ay ×5
- AI oyuncu (ön plan) kullanımı ×2
- Gelir: %80 oyuncu, %20 ajans

Hesap veritabanındaki `purchase_photo()` fonksiyonunda yapılır (istemci fiyatı değiştiremez). Arayüzdeki ön izleme `src/lib/pricing.ts`'ten gelir; katsayı değiştirirseniz iki yeri birlikte güncelleyin.

## Önemli tasarım kararları

- **Sözleşme anlık görüntüdür:** Satın alma anındaki yasaklar, taraf bilgileri ve fiyat `purchases` tablosuna kopyalanır. Oyuncu yasaklarını sonradan değiştirse de eski sözleşmeler etkilenmez.
- **Hesap silme:** Oyuncu katalogdan kalkar, satılmamış fotoğrafları silinir; satılmış lisanslar süre sonuna kadar sözleşmede görüntülenmeye devam eder.
- **Gizlilik:** IBAN, e-posta, telefon `profiles` tablosundadır ve firmalara görünmez. Fotoğraflar özel bucket'tadır, 1 saatlik imzalı URL ile gösterilir.

## Sonraki adımlar

- Online ödeme (iyzico / PayTR) — şu an satın alma doğrudan sözleşme oluşturur, ödeme fatura/havale ile alınır varsayılmıştır.
- Oyuncu ödemelerinin (payout) takibi ve "ödendi" işaretleme.
- Katalog görsellerine filigran.
- KVKK aydınlatma metni ve çerçeve sözleşme metninin hukukçu tarafından son hali.
