import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-32 -left-32 size-[32rem] rounded-full bg-neon/50 blur-[120px]" />
        <div className="absolute -right-20 bottom-0 size-80 rounded-full bg-fuchsia-500/30 blur-[100px]" />
        <div className="grid-bg absolute inset-0 opacity-20 invert" />
        <div className="relative [&_a]:text-white">
          <Logo />
        </div>
        <div className="relative">
          <h2 className="font-display text-5xl leading-tight font-bold tracking-tight">
            Yüzünü lisansla.
            <br />
            <span className="text-neon">Sınırlarını sen çiz.</span>
          </h2>
          <p className="mt-5 max-w-md text-white/60">
            Rüzgar Ajans güvencesiyle AI figüran ve AI oyuncu lisanslama. Her satın alma sözleşmeli, her yasak kayıt
            altında.
          </p>
        </div>
        <p className="relative text-sm text-white/40">Rüzgar Ajans · Beşiktaş, İstanbul</p>
      </aside>
      <main className="flex flex-col px-6 py-10 sm:px-12">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
        <Link href="/" className="text-center text-sm text-black/40 hover:text-neon">
          ← Ana sayfaya dön
        </Link>
      </main>
    </div>
  );
}
