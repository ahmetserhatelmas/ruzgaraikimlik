"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Building2, UserRound } from "lucide-react";
import { signIn } from "../actions";
import { FormMessage } from "@/components/form-message";

export function LoginForm({ initialTab, next }: { initialTab: "oyuncu" | "firma"; next: string }) {
  const [tab, setTab] = useState(initialTab);
  const [state, action, pending] = useActionState(signIn, undefined);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight">Tekrar hoş geldin</h1>
      <p className="mt-2 text-black/50">Hesap türünü seç ve giriş yap.</p>

      <div className="mt-8 grid grid-cols-2 gap-2 rounded-2xl bg-black/[0.04] p-1.5">
        {(
          [
            { id: "oyuncu", label: "Oyuncu girişi", icon: UserRound },
            { id: "firma", label: "Firma girişi", icon: Building2 },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition ${
              tab === id ? (id === "oyuncu" ? "bg-neon text-white neon-glow" : "bg-ink text-white") : "text-black/50 hover:text-ink"
            }`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      <form action={action} className="mt-8 space-y-5">
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="email">{tab === "oyuncu" ? "E-posta veya telefon" : "E-posta"}</label>
          <input
            id="email"
            name="email"
            type={tab === "oyuncu" ? "text" : "email"}
            required
            className="input"
            placeholder={tab === "oyuncu" ? "ornek@mail.com veya 05xx xxx xx xx" : "ornek@mail.com"}
          />
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <label className="label mb-0" htmlFor="password">Şifre</label>
            <Link href="/sifre" className="text-xs font-semibold text-neon hover:underline">Şifreni mi unuttun?</Link>
          </div>
          <input id="password" name="password" type="password" required className="input" placeholder="••••••••" />
        </div>
        <FormMessage state={state} />
        <button disabled={pending} className={`${tab === "oyuncu" ? "btn-neon" : "btn-dark"} w-full py-3`}>
          {pending ? "Giriş yapılıyor…" : tab === "oyuncu" ? "Oyuncu olarak giriş yap" : "Firma olarak giriş yap"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-black/50">
        {tab === "oyuncu" ? "Çekim randevun yok mu?" : "Hesabın yok mu?"}{" "}
        <Link href={tab === "oyuncu" ? "/basvuru" : "/kayit?tip=firma"} className="font-semibold text-neon hover:underline">
          {tab === "oyuncu" ? "Randevu al" : "Firma hesabı oluştur"}
        </Link>
      </p>
    </div>
  );
}
