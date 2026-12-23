"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUp } from "../actions";
import { FormMessage } from "@/components/form-message";

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, undefined);

  if (state?.message) {
    return (
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold">E-postanı kontrol et</h1>
        <div className="mt-6"><FormMessage state={state} /></div>
        <Link href="/giris?tip=firma" className="btn-ghost mt-6">Giriş sayfasına git</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold tracking-tight">Firma kaydı</h1>
      <p className="mt-2 text-black/50">Firma hesabınızı oluşturun ve lisanslı AI cast kataloğuna erişin.</p>
      <p className="mt-3 text-sm text-black/50">
        Oyuncuysan hesap açılmaz.{" "}
        <Link href="/basvuru" className="font-semibold text-neon hover:underline">Çekim randevusu al</Link>.
      </p>

      <form action={action} className="mt-8 space-y-4">
        <input type="hidden" name="tip" value="firma" />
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
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Yetkili ad soyad</label>
            <input name="full_name" required className="input" placeholder="Ad Soyad" />
          </div>
          <div>
            <label className="label">Telefon</label>
            <input name="phone" type="tel" required className="input" placeholder="05xx xxx xx xx veya +49 …" />
          </div>
        </div>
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
          <span>KVKK aydınlatma metnini okudum; firma bilgilerimin sözleşmelerde kullanılmasını kabul ediyorum.</span>
        </label>
        <FormMessage state={state} />
        <button disabled={pending} className="btn-dark w-full py-3">
          {pending ? "Oluşturuluyor…" : "Firma hesabı oluştur"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-black/50">
        Zaten hesabın var mı?{" "}
        <Link href="/giris?tip=firma" className="font-semibold text-neon hover:underline">Giriş yap</Link>
      </p>
    </div>
  );
}
