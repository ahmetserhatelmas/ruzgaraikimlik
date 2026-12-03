"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Building2, Camera, UserRound } from "lucide-react";
import { signUp } from "../actions";
import { FormMessage } from "@/components/form-message";

export function SignupForm({ initialTip }: { initialTip: "oyuncu" | "firma" }) {
  const [tip, setTip] = useState(initialTip);
  const [state, action, pending] = useActionState(signUp, undefined);
  const isTalent = tip === "oyuncu";

  if (state?.message) {
    return (
      <div className="text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-neon-soft text-neon">
          <Camera className="size-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold">E-postanı kontrol et</h1>
        <FormMessage state={state} />
        <Link href="/giris" className="btn-ghost mt-6">Giriş sayfasına git</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        {isTalent ? "Oyuncu başvurusu" : "Firma kaydı"}
      </h1>
      <p className="mt-2 text-black/50">
        {isTalent
          ? "Hesabını oluştur, ekibimiz Beşiktaş ofisimizde çekim için seninle iletişime geçsin."
          : "Firma hesabınızı oluşturun ve lisanslı AI cast kataloğuna erişin."}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-2 rounded-2xl bg-black/[0.04] p-1.5">
        {(
          [
            { id: "oyuncu", label: "Oyuncuyum", icon: UserRound },
            { id: "firma", label: "Yapım firmasıyım", icon: Building2 },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTip(id)}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
              tip === id ? (id === "oyuncu" ? "bg-neon text-white neon-glow" : "bg-ink text-white") : "text-black/50 hover:text-ink"
            }`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      <form action={action} className="mt-8 space-y-4">
        <input type="hidden" name="tip" value={tip} />
        {!isTalent && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Firma unvanı</label>
              <input name="company_name" required className="input" placeholder="Mavi Yapım A.Ş." />
            </div>
            <div>
              <label className="label">Vergi no</label>
              <input name="tax_number" required className="input" placeholder="1234567890" />
            </div>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">{isTalent ? "Ad soyad" : "Yetkili ad soyad"}</label>
            <input name="full_name" required className="input" placeholder="Ad Soyad" />
          </div>
          <div>
            <label className="label">Telefon</label>
            <input name="phone" type="tel" required className="input" placeholder="05xx xxx xx xx" />
          </div>
        </div>
        {isTalent && (
          <div>
            <label className="label">Şehir</label>
            <input name="city" className="input" defaultValue="İstanbul" />
          </div>
        )}
        <div>
          <label className="label">E-posta</label>
          <input name="email" type="email" required className="input" placeholder="ornek@mail.com" />
        </div>
        <div>
          <label className="label">Şifre</label>
          <input name="password" type="password" required minLength={8} className="input" placeholder="En az 8 karakter" />
        </div>
        <label className="flex items-start gap-3 text-sm text-black/60">
          <input type="checkbox" name="kvkk" className="mt-0.5 size-4 accent-neon" />
          <span>
            KVKK aydınlatma metnini okudum; {isTalent ? "fotoğraflarımın ajans tarafından lisanslama amacıyla işlenmesini" : "firma bilgilerimin sözleşmelerde kullanılmasını"} kabul ediyorum.
          </span>
        </label>
        <FormMessage state={state} />
        <button disabled={pending} className={`${isTalent ? "btn-neon" : "btn-dark"} w-full py-3`}>
          {pending ? "Oluşturuluyor…" : isTalent ? "Başvurumu gönder" : "Firma hesabı oluştur"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-black/50">
        Zaten hesabın var mı?{" "}
        <Link href={`/giris?tip=${tip}`} className="font-semibold text-neon hover:underline">Giriş yap</Link>
      </p>
    </div>
  );
}
