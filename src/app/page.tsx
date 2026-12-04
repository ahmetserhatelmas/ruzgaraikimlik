import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Building2,
  Camera,
  Check,
  Clock,
  FileText,
  Fingerprint,
  MapPin,
  PenLine,
  ScanFace,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { RESTRICTIONS } from "@/lib/restrictions";

const TALENT_STEPS = [
  { icon: UserRound, title: "Randevu al", text: "Adını, telefonunu ve e-postanı bırak. Beşiktaş ofisi için boş bir saati seç." },
  { icon: Camera, title: "Beşiktaş'ta çekim", text: "Ofisimize gel, AI üretimine uygun profesyonel çekimini yapalım." },
  { icon: PenLine, title: "Islak imza", text: "Haklarını ve sınırlarını netleştiren sözleşmeyi elden imzala." },
  { icon: Ban, title: "Yasaklarını sen belirle", text: "Alkol, siyaset, kumar… Yüzünün nerede kullanılamayacağına sen karar ver." },
  { icon: Wallet, title: "Kazan ve takip et", text: "Her lisans satışında kazancın hesabına geçer. Seni kimin aldığını anlık gör." },
];

const COMPANY_STEPS = [
  { icon: Building2, title: "Firma hesabı aç", text: "Unvan ve vergi bilgilerinle kayıt ol, kataloğa anında eriş." },
  { icon: Search, title: "Kataloğu tara", text: "Yaş, cinsiyet, şehir ve fiyata göre sırala. Her oyuncunun yasakları görünür." },
  { icon: Clock, title: "Süre ve rol seç", text: "AI figüran 2.000 TL ve 1 yıl. AI oyuncu için 3, 6, 12 veya 24 ay." },
  { icon: FileText, title: "Sözleşme anında hazır", text: "Satın aldığın an hak, süre ve yasakları içeren dijital sözleşme oluşur." },
  { icon: ShieldCheck, title: "Arşivin hep elinde", text: "Satın alımlar sayfasında tüm sözleşmelerin ve bitiş tarihleri tek yerde." },
];

const WALL = [
  { img: "13", name: "Ece E.", price: "₺2.000", bans: ["Siyasi", "Kumar"] },
  { img: "10", name: "Emre K.", price: "₺2.000", bans: ["Alkol"] },
  { img: "31", name: "Sevgi T.", price: "₺2.000", bans: ["Siyasi", "Şiddet"] },
  { img: "32", name: "Ali E.", price: "₺2.000", bans: ["Tütün"] },
  { img: "21", name: "Gizem Ç.", price: "₺2.000", bans: ["Cinsel", "Kumar"] },
  { img: "06", name: "Can A.", price: "₺2.000", bans: ["Siyasi"] },
  { img: "26", name: "Barış K.", price: "₺2.000", bans: ["Alkol", "Kripto"] },
  { img: "01", name: "Elif Y.", price: "₺2.000", bans: ["Siyasi", "Alkol"] },
];

const FAQ = [
  {
    q: "AI figüran / AI oyuncu tam olarak ne demek?",
    a: "Yapım şirketleri reklam, dizi, film ve dijital içeriklerde yapay zekâ ile üretilmiş karakterler kullanıyor. Bu karakterlerin gerçek bir insanın yüzüne dayanması için o kişinin izni ve lisansı gerekiyor. Rüzgar AI Kimlik, bu izni yasal, şeffaf ve ücretli hale getiriyor.",
  },
  {
    q: "Yüzüm istemediğim bir içerikte kullanılırsa ne olur?",
    a: "Her satın alma sözleşmesine o anki yasak listen işlenir. Yasak bir kullanım sözleşme ihlalidir; lisans iptal edilir ve hukuki süreç ajansımız tarafından yürütülür.",
  },
  {
    q: "Kazancımı nasıl alırım?",
    a: "Her satışta kazancın bakiyene eklenir ve panelinden anlık takip edilir. Profilinde kayıtlı IBAN'a düzenli olarak ödeme yapılır.",
  },
  {
    q: "Hesabımı silebilir miyim?",
    a: "Evet, istediğin an. Hesabını sildiğinde katalogdan anında kalkarsın ve yeni satış yapılamaz. Daha önce satılmış lisanslar yalnızca sözleşmedeki süre sonuna kadar geçerli kalır.",
  },
  {
    q: "Firmalar için fiyatlandırma nasıl işliyor?",
    a: "AI figüran lisansı her yüz için 2.000 TL ve 1 yıldır. AI oyuncu kullanımında süre 3, 6, 12 veya 24 ay seçilir; bedel fotoğrafın taban fiyatına göre satın almadan önce gösterilir.",
  },
];

export default function Home() {
  return (
    <div className="overflow-x-clip">
      {/* NAV */}
      <header className="sticky top-0 z-50 border-b border-black/5 bg-white sm:bg-white/75 sm:backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-5 sm:py-0">
          <Logo />
          <div className="hidden items-center gap-8 text-sm font-medium text-black/60 md:flex">
            <a href="#nedir" className="hover:text-neon">Bu ne?</a>
            <a href="#oyuncular" className="hover:text-neon">Oyuncular için</a>
            <a href="#firmalar" className="hover:text-neon">Firmalar için</a>
            <a href="#sss" className="hover:text-neon">SSS</a>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/giris" prefetch={false} className="btn-ghost flex-1 sm:flex-none">Giriş yap</Link>
            <Link href="/basvuru" prefetch={false} className="btn-neon flex-1 sm:flex-none">Randevu al</Link>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative">
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-neon/20 to-transparent md:hidden" />
        <div className="absolute -top-40 left-1/2 hidden size-[46rem] -translate-x-1/2 rounded-full bg-neon/25 blur-[140px] md:block" />
        <div className="absolute top-40 -right-40 hidden size-96 rounded-full bg-fuchsia-300/40 blur-[120px] md:block" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 pt-16 pb-24 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
          <div>
            <span className="chip border-neon/30 bg-neon-soft text-neon-deep">
              <Sparkles className="size-3.5" /> Türkiye&apos;nin ilk AI oyuncu lisans platformu
            </span>
            <h1 className="mt-6 font-display text-5xl leading-[1.02] font-bold tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Yüzün sahnede.
              <br />
              <span className="neon-text">Sen olmasan bile.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-black/60">
              Rüzgar Ajans güvencesiyle yüzünü <b className="text-ink">AI figüran</b> ve{" "}
              <b className="text-ink">AI oyuncu</b> olarak yapım şirketlerine lisansla. Sınırları sen
              çiz, her satıştan <b className="text-neon">kazan</b>. Firmalar ise sözleşmeli, yasakları
              belli, hukuken temiz dijital cast&apos;e saniyeler içinde ulaşsın.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/basvuru" prefetch={false} className="btn-neon px-7 py-3.5 text-base">
                Oyuncu olarak başvur <ArrowRight className="size-4" />
              </Link>
              <Link href="/kayit?tip=firma" prefetch={false} className="btn-dark px-7 py-3.5 text-base">
                Firma olarak cast seç
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-black/50">
              <span className="flex items-center gap-2"><Check className="size-4 text-neon" /> Islak imzalı sözleşme</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-neon" /> Yasakları oyuncu belirler</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-neon" /> Anında dijital lisans</span>
            </div>
          </div>

          <HeroVisual />
        </div>

        {/* MARQUEE */}
        <div className="relative border-y border-black/5 bg-ink py-4 text-white">
          <div className="flex w-max animate-marquee gap-10 font-display text-lg font-semibold whitespace-nowrap">
            {Array.from({ length: 2 }).map((_, k) => (
              <div key={k} className="flex gap-10">
                {["AI Figüran", "AI Oyuncu", "Dijital İkiz", "Lisanslı Yüz", "Islak İmza", "Kazanç Oyuncuya", "Yasaklar Sende", "Beşiktaş Stüdyo"].map((w) => (
                  <span key={w} className="flex items-center gap-10">
                    {w} <span className="text-neon">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEDİR */}
      <section id="nedir" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-28 [content-visibility:auto]">
        <div className="max-w-3xl">
          <p className="font-mono text-sm font-medium text-neon">{"// bu ne?"}</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Yapay zekâ yüz istiyor. <span className="text-black/35">Biz o yüzün sahibini koruyoruz.</span>
          </h2>
          <p className="mt-5 text-lg text-black/60">
            Reklamlardan dizilere, artık sahnelerin bir kısmı yapay zekâ ile üretiliyor. Rüzgar AI Kimlik,
            gerçek insanların yüzlerini izinli, sınırlı ve ücretli şekilde bu üretimlere açan bir pazar yeri.
          </p>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { icon: ScanFace, t: "Gerçek insan, dijital rol", d: "Profesyonel çekimle oluşturulan fotoğraflar, AI üretimlerinde referans yüz olarak lisanslanır." },
            { icon: Fingerprint, t: "Her kullanım kayıt altında", d: "Kim, hangi projede, ne kadar süreyle kullanıyor? Her satın alma ayrı bir sözleşmedir." },
            { icon: ShieldCheck, t: "Sınırlar net", d: "Oyuncu yasaklarını kendisi belirler; firma satın almadan önce bunları görür ve kabul eder." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="card group relative overflow-hidden transition hover:-translate-y-1 hover:border-neon/40 hover:shadow-[0_20px_60px_-20px_rgb(176_38_255/0.35)]">
              <div className="grid size-12 place-items-center rounded-2xl bg-neon-soft text-neon transition group-hover:bg-neon group-hover:text-white">
                <Icon className="size-6" />
              </div>
              <h3 className="mt-6 font-display text-xl font-bold">{t}</h3>
              <p className="mt-2 text-black/60">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OYUNCULAR */}
      <section id="oyuncular" className="scroll-mt-16 bg-neon-soft/50 py-28 [content-visibility:auto]">
        <div className="mx-auto max-w-7xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="font-mono text-sm font-medium text-neon">{"// oyuncular için"}</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                Bir kez çekil, <span className="neon-text">defalarca kazan.</span>
              </h2>
            </div>
            <Link href="/basvuru" prefetch={false} className="btn-neon">Randevu al <ArrowRight className="size-4" /></Link>
          </div>
          <Steps steps={TALENT_STEPS} />
        </div>
      </section>

      {/* KAST DUVARI */}
      <section className="mx-auto max-w-7xl px-5 py-28 [content-visibility:auto]">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-ink p-8 text-white sm:p-14">
          <div className="absolute -top-24 -right-24 hidden size-96 rounded-full bg-neon/40 blur-[100px] md:block" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="font-mono text-sm text-neon">{"// kast duvarı"}</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
                Her yüz bir rol. <span className="text-white/40">Her rol bir sözleşme.</span>
              </h2>
              <p className="mt-5 text-white/60">
                Firmalar kataloğu böyle görür: fotoğraf, fiyat ve oyuncunun kendi belirlediği yasaklar tek bakışta.
              </p>
            </div>
            <Link href="/kayit?tip=firma" prefetch={false} className="btn-neon">Kataloğa göz at <ArrowRight className="size-4" /></Link>
          </div>
          <div className="relative mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {WALL.map((w, i) => (
              <figure key={w.img} className={`group relative overflow-hidden rounded-3xl ${i % 2 ? "sm:translate-y-8" : ""}`}>
                <img src={`/hero/${w.img}.jpg`} alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover grayscale-[35%] transition duration-500 group-hover:scale-105 group-hover:grayscale-0" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />
                <div className="absolute inset-x-6 h-px animate-scan bg-neon opacity-0 shadow-[0_0_16px_3px_#b026ff] group-hover:opacity-100" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold">{w.name}</span>
                    <span className="font-display text-sm font-bold text-neon">{w.price}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {w.bans.map((b) => (
                      <span key={b} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                        <Ban className="size-2.5 text-red-400" /> {b}
                      </span>
                    ))}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FİRMALAR */}
      <section id="firmalar" className="mx-auto max-w-7xl scroll-mt-16 px-5 pb-28 [content-visibility:auto]">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-sm font-medium text-neon">{"// yapım şirketleri için"}</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Cast&apos;ini seç. <span className="text-black/35">Sözleşme kendiliğinden gelsin.</span>
            </h2>
            <p className="mt-4 text-black/60">
              Model izni, kullanım hakkı, süre ve yasaklar için haftalarca yazışmaya son. Her yüz önceden onaylı,
              her satın alma hukuken belgeli.
            </p>
          </div>
          <Link href="/kayit?tip=firma" prefetch={false} className="btn-dark">Firma hesabı aç <ArrowRight className="size-4" /></Link>
        </div>
        <Steps steps={COMPANY_STEPS} dark />
      </section>

      {/* YASAKLAR + SÖZLEŞME */}
      <section className="border-y border-black/5 bg-[#faf7ff] py-28 [content-visibility:auto]">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 lg:grid-cols-2">
          <div>
            <p className="font-mono text-sm font-medium text-neon">{"// haklar & yasaklar"}</p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Yüzün, <span className="neon-text">kuralların.</span>
            </h2>
            <p className="mt-5 text-lg text-black/60">
              Oyuncular profillerinden istedikleri an yasak ekleyip kaldırabilir. Firma satın aldığı anda geçerli olan
              liste sözleşmeye işlenir ve süre boyunca değişmez.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {RESTRICTIONS.map((r, i) => (
                <span key={r.code} className={i % 3 === 0 ? "chip-ban" : "chip"}>
                  {i % 3 === 0 && <Ban className="size-3" />} {r.label}
                </span>
              ))}
            </div>
          </div>
          <ContractPreview />
        </div>
      </section>

      {/* SSS */}
      <section id="sss" className="mx-auto max-w-4xl scroll-mt-16 px-5 py-28 [content-visibility:auto]">
        <p className="text-center font-mono text-sm font-medium text-neon">{"// sık sorulanlar"}</p>
        <h2 className="mt-3 text-center font-display text-4xl font-bold tracking-tight">Aklındakiler</h2>
        <div className="mt-12 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group card cursor-pointer p-0 open:border-neon/40">
              <summary className="flex list-none items-center justify-between gap-4 p-6 font-display text-lg font-semibold">
                {f.q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neon-soft text-neon transition group-open:rotate-45">+</span>
              </summary>
              <p className="px-6 pb-6 text-black/60">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-neon via-violet-600 to-fuchsia-500 p-12 text-center text-white sm:p-20">
          <div className="grid-bg absolute inset-0 opacity-30 invert" />
          <h2 className="relative font-display text-4xl font-bold tracking-tight text-balance sm:text-6xl">
            Geleceğin setinde yerini al.
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-lg text-white/80">
            Oyuncuysan çekim randevunu al, yapım şirketiysen kataloğa göz at.
          </p>
          <div className="relative mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/basvuru" prefetch={false} className="btn bg-white px-7 py-3.5 text-base text-neon-deep hover:bg-ink hover:text-white">
              Oyuncu başvurusu
            </Link>
            <Link href="/kayit?tip=firma" prefetch={false} className="btn border border-white/40 px-7 py-3.5 text-base text-white hover:bg-white/10">
              Firma kaydı
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 text-sm text-black/50">
          <Logo />
          <span className="flex items-center gap-2"><MapPin className="size-4" /> Rüzgar Ajans · Beşiktaş, İstanbul</span>
          <span>© {2026} Rüzgar Ajans. Tüm hakları saklıdır.</span>
        </div>
      </footer>
    </div>
  );
}

function Steps({ steps, dark }: { steps: typeof TALENT_STEPS; dark?: boolean }) {
  return (
    <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map(({ icon: Icon, title, text }, i) => (
        <li key={title} className="card relative transition hover:-translate-y-1 hover:border-neon/40">
          <span className="absolute top-5 right-6 font-mono text-xs text-black/25">0{i + 1}</span>
          <div className={`grid size-11 place-items-center rounded-2xl ${dark ? "bg-ink text-white" : "bg-neon text-white"}`}>
            <Icon className="size-5" />
          </div>
          <h3 className="mt-5 font-display text-lg font-bold">{title}</h3>
          <p className="mt-1.5 text-sm text-black/60">{text}</p>
        </li>
      ))}
    </ol>
  );
}

function HeroVisual() {
  return (
    <div className="relative mx-auto h-[520px] w-full max-w-[460px]">
      {/* arka kart */}
      <div className="absolute top-6 left-0 w-56 animate-float rounded-3xl border border-black/5 bg-white p-3 shadow-xl [--r:-8deg] [animation-delay:-2s]">
        <img src="/hero/10.jpg" alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-full rounded-2xl object-cover" />
        <div className="mt-3 flex items-center justify-between px-1 text-xs">
          <span className="font-semibold">Emre K.</span>
          <span className="text-black/40">AI Figüran</span>
        </div>
      </div>

      {/* ana kart */}
      <div className="absolute top-14 right-0 w-72 animate-float rounded-[1.75rem] bg-white p-3 neon-glow [--r:4deg]">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-neon-soft">
          <img src="/hero/01.jpg" alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-neon/50 via-transparent to-transparent mix-blend-multiply" />
          <div className="grid-bg absolute inset-0 opacity-25 invert" />
          <div className="absolute top-[18%] left-1/2 h-[46%] w-[58%] -translate-x-1/2 rounded-[40%] border border-white/70 shadow-[0_0_30px_rgb(176_38_255/0.6)]" />
          <div className="absolute inset-x-4 h-0.5 animate-scan bg-white shadow-[0_0_20px_4px_#b026ff]" />
          <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white">
            ● LİSANSA AÇIK
          </span>
        </div>
        <div className="space-y-2 p-2 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold">Elif Y., 27</span>
            <span className="font-display font-bold text-neon">₺2.000</span>
          </div>
          <div className="flex flex-wrap gap-1">
            <span className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> Siyasi</span>
            <span className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> Alkol</span>
            <span className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> Kumar</span>
          </div>
        </div>
      </div>

      {/* sözleşme bildirimi */}
      <div className="absolute top-[290px] left-0 z-10 w-64 animate-float rounded-2xl border border-black/5 bg-white p-4 shadow-2xl [animation-delay:-4s]">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-neon-soft text-neon"><FileText className="size-5" /></div>
          <div className="text-xs">
            <div className="font-semibold">Sözleşme oluşturuldu</div>
            <div className="text-black/50">Mavi Yapım · 12 ay · AI Oyuncu</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-ink px-3 py-2 text-xs text-white">
          <span className="text-white/60">Lisans bedeli</span>
          <span className="font-bold text-neon">₺27.000</span>
        </div>
      </div>
    </div>
  );
}

function ContractPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 hidden rounded-[2rem] bg-neon/20 blur-2xl md:block" />
      <div className="relative rounded-3xl border border-black/5 bg-white p-8 shadow-2xl">
        <div className="flex items-center justify-between border-b border-dashed border-black/10 pb-5">
          <div>
            <div className="font-mono text-xs text-black/40">SÖZLEŞME NO</div>
            <div className="font-mono font-semibold">RZG-20261203-A7F3C1</div>
          </div>
          <span className="chip border-green-200 bg-green-50 text-green-700">● Aktif</span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-6 text-sm">
          {[
            ["Lisans veren", "Elif Yılmaz"],
            ["Lisans alan", "Mavi Yapım A.Ş."],
            ["Kullanım", "AI Oyuncu"],
            ["Proje", "Kış Reklam Kampanyası"],
            ["Başlangıç", "03 Aralık 2026"],
            ["Bitiş", "03 Aralık 2027"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-black/40">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="rounded-2xl bg-red-50 p-4">
          <div className="text-xs font-semibold text-red-700 uppercase">Kullanım yasakları</div>
          <div className="mt-2 text-sm text-red-900/80">Siyasi içerik · Alkol reklamları · Kumar ve bahis</div>
        </div>
      </div>
    </div>
  );
}
