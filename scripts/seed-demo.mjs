// Demo verisi: 36 oyuncu (fotoğraf, fiyat, yasak), 3 firma, 1 admin ve örnek satışlar.
//   Yükle:    npm run seed:demo
//   Temizle:  npm run seed:demo -- --temizle
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !ANON || !SERVICE) {
  console.error(".env.local içinde NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY ve SUPABASE_SERVICE_ROLE_KEY olmalı.");
  process.exit(1);
}

const DOMAIN = "demo.ruzgarajans.com";
const PASSWORD = "Demo1234!";
const PHOTO_DIR = new URL("./demo-photos/", import.meta.url);
const admin = createClient(SUPABASE_URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

// [no, ad soyad, cinsiyet, yaş, şehir, boy, etiketler, yasaklar, taban fiyat, durum, bio, özel not]
const PEOPLE = [
  [1, "Elif Yılmaz", "kadin", 27, "İstanbul", 168, ["Uzun dalgalı saç", "Doğal", "Sıcak"], ["siyasi", "alkol", "kumar"], 4500, "active", "Tiyatro kökenli, reklam ve dizi deneyimli. Doğal ve samimi karakterlerde rahat."],
  [2, "Mert Kaya", "erkek", 31, "İstanbul", 182, ["Sakallı", "Esmer", "Kurumsal"], ["siyasi", "kumar"], 3800, "active", "Kurumsal reklam ve banka kampanyalarında yer aldı."],
  [3, "Zeynep Demir", "kadin", 22, "İzmir", 165, ["Sarışın", "Genç", "Enerjik"], ["cinsel", "tutun"], 3200, "active", "Üniversite öğrencisi, sosyal medya ve genç marka kampanyalarına uygun."],
  [4, "Ahmet Çelik", "erkek", 58, "Ankara", 174, ["Bıyıklı", "Baba figürü", "Güven veren"], ["siyasi", "dini"], 2600, "active", "Emekli öğretmen. Aile ve sigorta reklamlarında baba/dede rolleri."],
  [5, "Ayşe Şahin", "kadin", 45, "İstanbul", 163, ["Gözlüklü", "Profesyonel", "Kısa saç"], ["kumar", "finans"], 3400, "active", "Doktor, avukat, yönetici gibi profesyonel karakterlere uygun."],
  [6, "Can Arslan", "erkek", 24, "Antalya", 185, ["Kıvırcık", "Atletik", "Gülümseyen"], ["siyasi"], 2900, "active", "Spor eğitmeni. Spor giyim ve enerji içeceği kampanyaları."],
  [7, "Selin Aydın", "kadin", 34, "İstanbul", 170, ["Kızıl saç", "Çilli", "Zarif"], ["cinsel", "siddet", "alkol"], 4200, "active", "Kozmetik ve moda çekimlerinde deneyimli."],
  [8, "Burak Öztürk", "erkek", 40, "İstanbul", 180, ["Kel", "Sakallı", "Sert"], ["dini", "haber"], 3100, "active", "Aksiyon ve polisiye projelerde sert karakterler."],
  [9, "Defne Koç", "kadin", 19, "Eskişehir", 162, ["At kuyruğu", "Öğrenci", "Neşeli"], ["cinsel", "alkol", "tutun", "kumar"], 2400, "active", "Kampüs, eğitim ve teknoloji içerikleri için genç yüz."],
  [10, "Emre Kurt", "erkek", 28, "İstanbul", 183, ["Klasik", "Bakımlı", "Romantik"], ["alkol"], 3600, "active", "Dizi oyuncusu. Romantik başrol ve lüks marka reklamları."],
  [11, "Fatma Yıldız", "kadin", 62, "Bursa", 158, ["Anneanne", "Sıcak", "Topuz"], ["siyasi", "siddet", "kotu_karakter"], 2200, "active", "Gıda ve aile reklamlarında sevecen anneanne rolleri."],
  [12, "Kerem Polat", "erkek", 36, "İstanbul", 178, ["Dalgalı saç", "Kirli sakal", "Yaratıcı"], ["finans"], 3000, "active", "Grafik tasarımcı. Kahve, teknoloji ve yaşam tarzı markaları."],
  [13, "Ece Erdoğan", "kadin", 29, "İstanbul", 172, ["Kıvırcık", "Cesur", "Kırmızı ruj"], ["siyasi", "kumar"], 3200, "active", "Moda ve müzik klibi deneyimli, güçlü kadın karakterleri."],
  [14, "Hakan Aksoy", "erkek", 49, "İstanbul", 179, ["Kır saç", "Takım elbise", "CEO"], ["siyasi", "haber"], 4800, "active", "Holding, banka ve otomotiv reklamları için yönetici profili."],
  [15, "Nazlı Güneş", "kadin", 25, "Muğla", 167, ["Doğal", "Uzun düz saç", "Sakin"], ["cinsel"], 2700, "active", "Yoga eğitmeni. Sağlıklı yaşam ve doğal ürün kampanyaları."],
  [16, "Oğuz Şimşek", "erkek", 21, "İstanbul", 181, ["Asker tıraşı", "Genç", "Soğuk"], ["siyasi", "dini"], 2300, "active", "Moda ve streetwear çekimleri, gerilim dizileri."],
  [17, "Deniz Kılıç", "kadin", 38, "İzmir", 164, ["Kısa saç", "Neşeli", "Anne"], ["alkol", "tutun"], 2800, "active", "Ev ürünleri ve perakende reklamlarında enerjik anne rolleri."],
  [18, "Serkan Doğan", "erkek", 66, "Ankara", 172, ["Beyaz sakal", "Dede", "Bilge"], ["siyasi", "kumar", "finans"], 2500, "active", "Emekli mühendis. Emeklilik, ilaç ve aile kampanyaları."],
  [19, "Buse Aktaş", "kadin", 23, "İstanbul", 174, ["Uzun siyah saç", "Zarif", "Model"], ["cinsel", "siyasi"], 3900, "active", "Mücevher ve lüks moda çekimleri."],
  [20, "Onur Yavuz", "erkek", 33, "İstanbul", 176, ["Gözlüklü", "Yazılımcı", "Sempatik"], ["kumar"], 2700, "active", "Yazılım mühendisi. Teknoloji, fintech ve eğitim içerikleri."],
  [21, "Gizem Çetin", "kadin", 41, "İstanbul", 169, ["Röfleli", "Şık", "Lüks"], ["cinsel", "kumar"], 3600, "active", "Gayrimenkul ve lüks yaşam markaları için sofistike profil."],
  [22, "Tolga Bulut", "erkek", 27, "İstanbul", 184, ["Topuz saç", "Sakallı", "Sanatçı"], ["siyasi", "saglik"], 2800, "active", "Müzisyen. Festival, müzik ve yaşam tarzı kampanyaları."],
  [23, "İrem Kara", "kadin", 26, "Ankara", 166, ["Kıvırcık", "Çilli", "Güler yüzlü"], ["alkol"], 2900, "active", "Gıda, içecek ve tatil reklamlarında enerjik yüz."],
  [24, "Murat Özkan", "erkek", 44, "Trabzon", 177, ["Bıyıklı", "Usta", "Sert"], ["siyasi", "dini", "kotu_karakter"], 2100, "active", "İnşaat ve otomotiv sektörü reklamlarında usta rolleri."],
  [25, "Hande Uçar", "kadin", 52, "İstanbul", 165, ["Kısa sarı saç", "Sofistike", "Yönetici"], ["siyasi"], 3300, "active", "Kurumsal iletişim ve bankacılık kampanyaları."],
  [26, "Barış Koçak", "erkek", 30, "Antalya", 180, ["Bronz", "Gülümseyen", "Akdenizli"], ["alkol", "finans"], 2600, "active", "Turizm ve otel tanıtımları için sıcak yüz."],
  [27, "Melis Ateş", "kadin", 20, "İstanbul", 163, ["Örgü saç", "Genç", "Tatlı"], ["cinsel", "alkol", "tutun", "siddet"], 2400, "active", "Eğitim, oyun ve genç marka içerikleri."],
  [28, "Cem Yalçın", "erkek", 55, "İstanbul", 175, ["Gözlüklü", "Akademisyen", "Keçi sakal"], ["haber", "saglik"], 2900, "active", "Akademisyen. Belgesel tarzı ve bilim içerikleri (haber hariç)."],
  [29, "Pınar Acar", "kadin", 36, "Kocaeli", 166, ["Anne", "Doğal", "Şefkatli"], ["kumar", "alkol"], 2500, "active", "Bebek ürünleri ve aile reklamlarında anne rolleri."],
  [30, "Yusuf Kaplan", "erkek", 19, "İstanbul", 178, ["Dağınık saç", "Öğrenci", "Utangaç"], ["alkol", "tutun", "kumar"], 2000, "active", "Lise/üniversite öğrencisi rolleri."],
  [31, "Sevgi Taş", "kadin", 68, "İzmir", 156, ["Beyaz kıvırcık", "Nine", "Sevecen"], ["siyasi", "siddet"], 1800, "active", "Gıda ve bayram reklamlarının vazgeçilmez ninesi."],
  [32, "Ali Er", "erkek", 37, "İzmir", 186, ["Afro-Türk", "Sakallı", "Güler yüzlü"], ["tutun"], 2900, "active", "Spor, müzik ve telekom kampanyalarında deneyimli."],
  [33, "Lara Bayram", "kadin", 28, "İstanbul", 177, ["Model", "Topuz", "Keskin hatlar"], ["cinsel", "siyasi", "kumar"], 5200, "active", "Haute couture ve kozmetik kampanyaları."],
  [34, "Kaan Özer", "erkek", 25, "İstanbul", 183, ["Sporcu", "Fit", "Kısa saç"], ["siyasi", "saglik"], 3100, "pending", "Futbolcu. Spor ve sağlıklı yaşam markaları."],
  [35, "Merve Tekin", "kadin", 30, "Konya", 164, ["Başörtülü", "Sıcak", "Zarif"], ["cinsel", "alkol", "kumar", "tutun"], 2800, "pending", "Moda, perakende ve aile kampanyaları."],
  [36, "Umut Sarı", "erkek", 47, "İstanbul", 181, ["Kızıl sakal", "Neşeli", "Baba"], ["siyasi"], 2600, "pending", "Gıda ve ev geliştirme markalarında neşeli baba."],
];

const NOTES = {
  1: "Rakip GSM operatörlerinin reklamlarında kullanılamaz.",
  7: "Estetik/cerrahi öncesi-sonrası içeriklerinde kullanılamaz.",
  14: "Rakip banka kampanyalarında kullanılamaz.",
  33: "Fast fashion markalarında kullanılamaz.",
};

const COMPANIES = [
  { key: "firma", company_name: "Mavi Yapım A.Ş.", person: "Selim Yurt", tax_office: "Beşiktaş", tax_number: "6120458931", address: "Levazım Mah. Koru Sok. No:2, Beşiktaş/İstanbul", website: "maviyapim.com" },
  { key: "firma2", company_name: "Kuzey Film Prodüksiyon Ltd. Şti.", person: "Aslı Kuzey", tax_office: "Kadıköy", tax_number: "5874120396", address: "Caferağa Mah. Moda Cad. No:18, Kadıköy/İstanbul", website: "kuzeyfilm.com" },
  { key: "firma3", company_name: "Atlas Reklam Ajansı", person: "Okan Atlas", tax_office: "Şişli", tax_number: "1039485726", address: "Esentepe Mah. Büyükdere Cad. No:120, Şişli/İstanbul", website: "atlasreklam.com" },
];

const PROJECTS = [
  "Kış Reklam Kampanyası", "Bayram Özel Filmi", "Yeni Sezon Lansmanı", "Dijital Dizi – 1. Sezon",
  "Banka Mobil Uygulama Reklamı", "Turizm Tanıtım Filmi", "Gıda Markası Sosyal Medya Serisi",
  "Otomotiv Lansman Filmi", "Kozmetik Kampanyası 2027", "E-ticaret Kasım İndirimleri",
];

const pad = (n) => String(n).padStart(2, "0");
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const email = (local) => `${local}@${DOMAIN}`;
const phone = () => `05${rnd(30, 55)} ${rnd(100, 999)} ${rnd(10, 99)} ${rnd(10, 99)}`;
const iban = () => "TR" + Array.from({ length: 24 }, () => rnd(0, 9)).join("");
const daysAgo = (d) => new Date(Date.now() - d * 864e5);

async function findUserId(mail) {
  const { data } = await admin.from("profiles").select("id").eq("email", mail).maybeSingle();
  return data?.id ?? null;
}

async function ensureUser(mail, meta) {
  const { data, error } = await admin.auth.admin.createUser({
    email: mail,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: meta,
  });
  if (data?.user) return data.user.id;
  const existing = await findUserId(mail);
  if (existing) return existing;
  throw new Error(`${mail}: ${error?.message}`);
}

async function clean() {
  const { data } = await admin.from("profiles").select("id, email").like("email", `%@${DOMAIN}`);
  const ids = (data ?? []).map((p) => p.id);
  if (!ids.length) return console.log("Silinecek demo verisi yok.");

  await admin.from("purchases").delete().in("talent_id", ids);
  await admin.from("purchases").delete().in("company_id", ids);
  for (const id of ids) {
    const { data: files } = await admin.storage.from("talent-photos").list(id);
    if (files?.length) await admin.storage.from("talent-photos").remove(files.map((f) => `${id}/${f.name}`));
    await admin.auth.admin.deleteUser(id);
  }
  console.log(`${ids.length} demo hesabı ve fotoğrafları silindi.`);
}

async function seed() {
  console.log(`Oyuncular oluşturuluyor (${PEOPLE.length})…`);
  const photos = [];

  for (const [no, name, gender, age, city, height, tags, restrictions, price, status, bio] of PEOPLE) {
    const id = await ensureUser(email(`oyuncu${pad(no)}`), { role: "talent", full_name: name, city });
    const signed = daysAgo(rnd(20, 200));

    await admin.from("profiles").update({ full_name: name, phone: phone(), iban: iban() }).eq("id", id);
    const { error: tErr } = await admin
      .from("talents")
      .update({
        display_name: name,
        bio,
        city,
        gender,
        birth_year: new Date().getFullYear() - age,
        height_cm: height,
        appearance_tags: tags,
        restrictions,
        restrictions_note: NOTES[no] ?? null,
        status,
        contract_signed_at: status === "active" ? signed.toISOString() : null,
        contract_ref: status === "active" ? `BJK-2026-${String(no * 37).padStart(4, "0")}` : null,
        created_at: daysAgo(rnd(25, 220)).toISOString(),
      })
      .eq("id", id);
    if (tErr) throw new Error(`${name}: ${tErr.message}`);

    await admin.from("talent_photos").delete().eq("talent_id", id);
    const variants = [
      { file: `${pad(no)}-a.jpg`, title: "Portre · stüdyo", price },
      { file: `${pad(no)}-b.jpg`, title: "Yakın plan", price: Math.round((price * 0.8) / 50) * 50 },
    ];
    for (const [i, v] of variants.entries()) {
      const path = `${id}/demo-${i}.jpg`;
      const body = readFileSync(new URL(v.file, PHOTO_DIR));
      const { error: upErr } = await admin.storage
        .from("talent-photos")
        .upload(path, body, { contentType: "image/jpeg", upsert: true });
      if (upErr) throw new Error(`${name} fotoğraf: ${upErr.message}`);
      const { data: ph, error: phErr } = await admin
        .from("talent_photos")
        .insert({ talent_id: id, storage_path: path, title: v.title, price: v.price, sort_order: i })
        .select("id")
        .single();
      if (phErr) throw new Error(`${name} fotoğraf kaydı: ${phErr.message}`);
      if (status === "active") photos.push({ id: ph.id, talentId: id, no });
    }
    process.stdout.write(".");
  }
  console.log(" tamam");

  console.log("Firmalar oluşturuluyor…");
  const companyIds = [];
  for (const c of COMPANIES) {
    const id = await ensureUser(email(c.key), {
      role: "company",
      full_name: c.person,
      company_name: c.company_name,
      tax_number: c.tax_number,
    });
    await admin.from("profiles").update({ full_name: c.person, phone: phone() }).eq("id", id);
    await admin
      .from("companies")
      .update({
        company_name: c.company_name,
        authorized_person: c.person,
        tax_office: c.tax_office,
        tax_number: c.tax_number,
        address: c.address,
        website: c.website,
        approved: true,
      })
      .eq("id", id);
    companyIds.push({ ...c, id });
  }

  const adminId = await ensureUser(email("admin"), { role: "talent", full_name: "Rüzgar Ajans" });
  await admin.from("profiles").update({ role: "admin", full_name: "Rüzgar Ajans" }).eq("id", adminId);
  await admin.from("talents").delete().eq("id", adminId);

  const { count } = await admin
    .from("purchases")
    .select("id", { count: "exact", head: true })
    .in("company_id", companyIds.map((c) => c.id));

  if (count) {
    console.log(`Firmaların zaten ${count} satın alması var, satışlar atlandı.`);
  } else {
    console.log("Örnek satışlar oluşturuluyor…");
    // Elif Yılmaz (01) demo oyuncu hesabında satış görülsün diye her firmadan bir alım garanti.
    const elif = photos.filter((p) => p.no === 1);
    let made = 0;
    for (const c of companyIds) {
      const client = createClient(SUPABASE_URL, ANON, { auth: { persistSession: false } });
      const { error: sErr } = await client.auth.signInWithPassword({ email: email(c.key), password: PASSWORD });
      if (sErr) throw new Error(`${c.company_name} giriş: ${sErr.message}`);

      const chosen = [pick(elif), ...Array.from({ length: rnd(6, 9) }, () => pick(photos))];
      for (const ph of chosen) {
        const usage = Math.random() < 0.6 ? "figuran" : "oyuncu";
        const { data: pid, error } = await client.rpc("purchase_photo", {
          p_photo_id: ph.id,
          p_usage: usage,
          p_months: usage === "figuran" ? 12 : pick([3, 6, 6, 12, 12, 24]),
          p_project: pick(PROJECTS),
        });
        if (error) throw new Error(`Satın alma: ${error.message}`);

        // Satışları son aylara yay; bir kısmının süresi dolmuş görünsün.
        const { data: row } = await admin.from("purchases").select("duration_months").eq("id", pid).single();
        const start = daysAgo(rnd(1, 300));
        const end = new Date(start);
        end.setMonth(end.getMonth() + row.duration_months);
        await admin
          .from("purchases")
          .update({ starts_at: start.toISOString(), ends_at: end.toISOString(), created_at: start.toISOString() })
          .eq("id", pid);
        made++;
      }
      await client.auth.signOut();
    }
    console.log(`${made} satış oluşturuldu.`);
  }

  console.log(`
Demo hazır. Tüm şifreler: ${PASSWORD}
  Firma girişi : ${email("firma")}   (ayrıca firma2, firma3)
  Oyuncu girişi: ${email("oyuncu01")}  (oyuncu01 … oyuncu36)
  Admin girişi : ${email("admin")}   (oyuncu veya firma sekmesinden girebilir)
Temizlemek için: npm run seed:demo -- --temizle`);
}

try {
  if (process.argv.includes("--temizle")) await clean();
  else await seed();
} catch (e) {
  console.error("\nHata:", e.message);
  process.exit(1);
}
