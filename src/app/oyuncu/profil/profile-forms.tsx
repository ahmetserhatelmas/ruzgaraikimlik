"use client";

import { useActionState, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { changeMyPassword, deleteMyAccount, updateTalentProfile } from "../actions";
import { FormMessage } from "@/components/form-message";
import { CITIES, cityOf } from "@/lib/cities";
import { HEIGHTS, heightOf } from "@/lib/heights";
import { NATIONALITIES } from "@/lib/nationalities";
import type { Profile, Talent } from "@/lib/types";

export function TalentProfileForm({ profile, talent }: { profile: Profile; talent: Talent }) {
  const [state, action, pending] = useActionState(updateTalentProfile, undefined);

  return (
    <form action={action} className="card space-y-5">
      <h2 className="font-display text-xl font-bold">Kişisel bilgiler</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ad soyad" name="full_name" defaultValue={profile.full_name} required />
        <Field label="Telefon" name="phone" defaultValue={profile.phone ?? ""} />
        <div>
          <label className="label">Şehir</label>
          <select name="city" defaultValue={cityOf(talent.city) || talent.city || ""} className="input">
            <option value="">Seçin</option>
            {talent.city && !cityOf(talent.city) && <option value={talent.city}>{talent.city}</option>}
            {CITIES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Uyruk</label>
          <select name="nationality" defaultValue={talent.nationality ?? "Türkiye"} className="input">
            {NATIONALITIES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Cinsiyet</label>
          <select name="gender" defaultValue={talent.gender ?? ""} className="input">
            <option value="">Belirtilmemiş</option>
            <option value="kadin">Kadın</option>
            <option value="erkek">Erkek</option>
            <option value="diger">Diğer</option>
          </select>
        </div>
        <Field label="Doğum yılı" name="birth_year" type="number" defaultValue={talent.birth_year?.toString() ?? ""} />
        <div>
          <label className="label">Boy</label>
          <select name="height_cm" defaultValue={talent.height_cm ? String(talent.height_cm) : ""} className="input">
            <option value="">Seçin</option>
            {talent.height_cm && !heightOf(String(talent.height_cm)) && <option value={talent.height_cm}>{talent.height_cm} cm</option>}
            {HEIGHTS.map((item) => (
              <option key={item} value={item}>{item} cm</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Kısa tanıtım</label>
        <textarea name="bio" rows={3} defaultValue={talent.bio ?? ""} className="input" placeholder="Firmaların göreceği kısa bir tanıtım" />
      </div>
      <div>
        <Field label="IBAN (ödemeler için)" name="iban" defaultValue={profile.iban ?? ""} placeholder="TR00 0000 0000 0000 0000 0000 00" />
        <p className="mt-1.5 text-xs text-black/40">IBAN bilgin firmalarla paylaşılmaz.</p>
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changeMyPassword, undefined);

  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Şifremi değiştir</h2>
      <p className="text-sm text-black/55">Eski şifren doğruysa yeni şifren kaydedilir.</p>
      <div>
        <label className="label" htmlFor="current_password">Eski şifre</label>
        <input id="current_password" name="current_password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="new_password">Yeni şifre</label>
        <input id="new_password" name="new_password" type="password" required minLength={8} autoComplete="new-password" className="input" placeholder="En az 8 karakter" />
      </div>
      <div>
        <label className="label" htmlFor="new_password_again">Yeni şifre tekrar</label>
        <input id="new_password_again" name="new_password_again" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Güncelleniyor…" : "Şifreyi güncelle"}</button>
    </form>
  );
}

export function DeleteAccount({ activeLicenses }: { activeLicenses: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(deleteMyAccount, undefined);

  return (
    <section className="card border-red-200">
      <h2 className="flex items-center gap-2 font-display text-xl font-bold text-red-700">
        <AlertTriangle className="size-5" /> Hesabımı sil
      </h2>
      <p className="mt-2 text-sm text-black/60">
        Hesabın silindiğinde profilin katalogdan anında kaldırılır ve yeni satış yapılamaz. Satılmamış fotoğrafların
        kalıcı olarak silinir.
        {activeLicenses > 0 && (
          <>
            {" "}
            <b>{activeLicenses} aktif lisansın</b> sözleşmedeki bitiş tarihine kadar firmalar için geçerli kalacaktır.
          </>
        )}
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-ghost mt-5 border-red-200 text-red-600 hover:border-red-500 hover:text-red-700">
          Hesabımı silmek istiyorum
        </button>
      ) : (
        <form action={action} className="mt-5 space-y-3">
          <label className="label">Onaylamak için SİL yaz</label>
          <input name="confirm" className="input max-w-xs" autoComplete="off" />
          <FormMessage state={state} />
          <div className="flex gap-2">
            <button disabled={pending} className="btn-danger">{pending ? "Siliniyor…" : "Kalıcı olarak sil"}</button>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Vazgeç</button>
          </div>
        </form>
      )}
    </section>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" {...props} />
    </div>
  );
}
