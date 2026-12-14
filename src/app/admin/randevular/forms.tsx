"use client";

import { useActionState } from "react";
import { cancelApplication } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { FormMessage } from "@/components/form-message";
import type { FormState } from "@/app/(auth)/actions";

export function CancelForm({ applicationId, name }: { applicationId: string; name: string }) {
  return (
    <ConfirmForm
      action={cancelApplication}
      fields={{ application_id: applicationId }}
      message={`${name} randevusunu iptal etmek istediğinize emin misiniz?`}
      label="Randevuyu iptal et"
      buttonClass="text-xs text-black/45 hover:text-red-600"
    />
  );
}

export function SlotForm({ action }: { action: (state: FormState, form: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Tek saat ekle</h2>
      <div>
        <label className="label" htmlFor="starts_at">Tarih ve saat (İstanbul)</label>
        <input id="starts_at" name="starts_at" type="datetime-local" required className="input" />
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Ekleniyor…" : "Saati ekle"}</button>
    </form>
  );
}

export function DirectAccountForm({ action }: { action: (state: FormState, form: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold">Randevusuz hesap aç</h2>
        <p className="mt-1 text-sm text-black/55">Çekim randevusu olmadan oyuncu girişi oluşturur.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="direct_name">Ad soyad</label>
          <input id="direct_name" name="full_name" required minLength={3} className="input" placeholder="Ad Soyad" />
        </div>
        <div>
          <label className="label" htmlFor="direct_phone">Telefon</label>
          <input id="direct_phone" name="phone" type="tel" className="input" placeholder="05xx" />
        </div>
        <div>
          <label className="label" htmlFor="direct_email">E-posta</label>
          <input id="direct_email" name="email" type="email" required className="input" placeholder="ornek@mail.com" />
        </div>
        <div>
          <label className="label" htmlFor="direct_password">Şifre</label>
          <input id="direct_password" name="password" type="text" className="input" placeholder="Boş bırakılırsa otomatik" />
          <p className="mt-1 text-xs leading-relaxed text-black/45">Boş bırakırsan şifre, ismin ilk harfi, soyadı (İngilizce karakter) ve telefonun son 2 hanesi olur. Örnek: Ahmet Elmas, 34 → AElmas34.</p>
        </div>
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Açılıyor…" : "Hesabı aç"}</button>
    </form>
  );
}

export function AccountForm({
  action,
  applicationId,
  email,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  applicationId: string;
  email: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex min-w-56 flex-col items-start gap-2">
      <input type="hidden" name="application_id" value={applicationId} />
      <input name="email" type="email" required defaultValue={email} aria-label="Giriş e-postası" className="input w-full py-1.5 text-xs" />
      <div className="flex items-center gap-2">
        <input name="password" type="text" placeholder="Boşsa otomatik" title="Boş bırakırsan şifre, ismin ilk harfi, soyadı ve telefonun son 2 hanesi olur." className="input w-36 py-1.5" />
        <button disabled={pending} className="btn-neon px-3 py-1.5 text-xs">{pending ? "…" : "Hesabı aç"}</button>
      </div>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
      {state?.message && <span className="text-xs text-green-700">{state.message}</span>}
    </form>
  );
}
