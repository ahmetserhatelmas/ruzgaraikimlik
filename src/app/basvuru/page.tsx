import Link from "next/link";
import { ArrowRight, Camera, Check, MapPin, PenLine, UserRound, Wallet } from "lucide-react";
import { Logo } from "@/components/logo";

const STEPS = [
  {
    icon: UserRound,
    title: "Randevunu ayır",
    text: "Adını ve telefonunu bırak, e-posta isteğe bağlı. Beşiktaş ofisi için boş bir saat seç. Çekim bitince ekibimiz hesabını senin için kurar.",
  },
  {
    icon: Camera,
    title: "Ofiste çekim",
    text: "Profesyonel yüz fotoğrafın çekilir. İstersen video ve ses de alınır. Bunlar, firmaların AI figüran ve AI oyuncu üretiminde kullanacağı referanstır.",
  },
  {
    icon: PenLine,
    title: "Islak imza",
    text: "Hakların ve kullanılamayacak içerikler elden imzalanır. Siyaset, alkol, kumar gibi yasakları sen belirlersin. Firma satın almadan önce bu listeyi görür.",
  },
  {
    icon: Wallet,
    title: "Lisanslanır, kazancın görünür",
    text: "Çekimden sonra ekibimiz hesabını açar. AI figüran 2.000 TL ve 1 yıldır. Video ve ses paketi 5.000 TL ve 1 yıldır. Her satış panelindeki Kazancım bölümüne düşer.",
  },
];

export default function ApplicationIntroPage() {
  return (
    <div className="min-h-screen bg-[#faf9fc]">
      <header className="border-b border-black/5 bg-white/80 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo />
          <Link href="/" className="btn-ghost">Ana sayfa</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-14">
        <div className="grid items-start gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <span className="chip border-neon/30 bg-neon-soft text-neon-deep">Başvurudan önce</span>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-balance sm:text-6xl">
              Çekime gelmeden <span className="neon-text">süreci gör.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-black/60">
              Randevu almak, yüzünün hemen satışa çıkması demek değil. Önce Beşiktaş ofisinde çekim ve ıslak imza var.
              Hesabını çekimden sonra ekibimiz açar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/basvuru/randevu" className="btn-neon px-6 py-3.5 text-base">
                Randevu saatini seç <ArrowRight className="size-4" />
              </Link>
              <Link href="/" className="btn-ghost px-6 py-3.5">Ana sayfaya dön</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-black/55">
              <span className="flex items-center gap-2"><Check className="size-4 text-neon" /> Hesap çekimden sonra açılır</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-neon" /> Yasakları sen koyarsın</span>
              <span className="flex items-center gap-2"><MapPin className="size-4 text-neon" /> Beşiktaş ofisi</span>
            </div>
          </div>

          <aside className="card">
            <p className="font-mono text-xs font-medium text-neon">Ofiste ne olur</p>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-black/70">
              <li>AI üretimine uygun yüz fotoğrafı çekilir.</li>
              <li>İstersen kısa bir video ve ses kaydı da alınır.</li>
              <li>Hakların ve yasakların ıslak imzayla kesinleşir.</li>
              <li>Çekim bitince ekibimiz hesabını senin için kurar.</li>
            </ul>
            <Link href="/basvuru/randevu" className="btn-neon mt-6 w-full">
              Boş saatlere bak
            </Link>
          </aside>
        </div>

        <ol className="mt-14 grid gap-4 sm:grid-cols-2">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="card relative">
              <span className="absolute top-5 right-6 font-mono text-xs text-black/25">0{index + 1}</span>
              <div className="grid size-11 place-items-center rounded-2xl bg-neon text-white">
                <Icon className="size-5" />
              </div>
              <h2 className="mt-5 font-display text-xl font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-black/60">{text}</p>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
