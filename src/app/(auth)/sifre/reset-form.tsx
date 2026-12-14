"use client";

import { useActionState } from "react";
import Link from "next/link";
import { FormMessage } from "@/components/form-message";
import { requestPasswordCode, resetPasswordWithCode } from "./actions";

export function ResetForm({ email }: { email: string }) {
  const [requestState, requestCode, requesting] = useActionState(requestPasswordCode, undefined);
  const [resetState, resetPassword, resetting] = useActionState(resetPasswordWithCode, undefined);
  const done = Boolean(resetState?.message);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight">Şifreni sıfırla</h1>
      <p className="mt-2 text-black/50">
        Hesabının e-postasına 6 haneli bir kod gönderilir. Kod 10 dakika geçerlidir.
      </p>

      {!email && !done && (
        <form action={requestCode} className="mt-8 space-y-5">
          <div>
            <label className="label" htmlFor="email">E-posta</label>
            <input id="email" name="email" type="email" required className="input" placeholder="ornek@mail.com" />
          </div>
          <FormMessage state={requestState} />
          <button disabled={requesting} className="btn-neon w-full py-3">
            {requesting ? "Gönderiliyor…" : "Kodu gönder"}
          </button>
        </form>
      )}

      {email && !done && (
        <form action={resetPassword} className="mt-8 space-y-5">
          <input type="hidden" name="email" value={email} />
          <p className="text-sm text-black/60">
            Kod <span className="font-semibold text-ink">{email}</span> adresine gönderildi.
          </p>
          <div>
            <label className="label" htmlFor="code">6 haneli kod</label>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              pattern="[0-9]{6}"
              className="input tracking-[0.4em]"
              placeholder="000000"
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Yeni şifre</label>
            <input id="password" name="password" type="password" required minLength={8} className="input" placeholder="En az 8 karakter" />
          </div>
          <div>
            <label className="label" htmlFor="password_again">Yeni şifre tekrar</label>
            <input id="password_again" name="password_again" type="password" required minLength={8} className="input" />
          </div>
          <FormMessage state={resetState} />
          <button disabled={resetting} className="btn-neon w-full py-3">
            {resetting ? "Kaydediliyor…" : "Şifreyi güncelle"}
          </button>
          <p className="text-center text-sm">
            <Link href="/sifre" className="font-semibold text-neon">Başka adrese kod gönder</Link>
          </p>
        </form>
      )}

      {resetState?.message && (
        <div className="mt-8">
          <FormMessage state={resetState} />
          <Link href="/giris" className="btn-neon mt-5 w-full py-3">Giriş yap</Link>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-black/50">
        <Link href="/giris" className="font-semibold text-neon hover:underline">Girişe dön</Link>
      </p>
    </div>
  );
}
