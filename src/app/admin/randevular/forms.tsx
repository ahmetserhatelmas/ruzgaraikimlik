"use client";

import { useActionState, useState } from "react";
import { cancelApplication, saveStudioWeekday } from "@/app/admin/actions";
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

const WEEKDAYS = [
  { n: 1, label: "Pzt" },
  { n: 2, label: "Sal" },
  { n: 3, label: "Çar" },
  { n: 4, label: "Per" },
  { n: 5, label: "Cum" },
  { n: 6, label: "Cmt" },
  { n: 7, label: "Paz" },
];

export function WeekdayForm({ open }: { open: number[] }) {
  const [days, setDays] = useState(() => new Set(open));
  const [error, setError] = useState("");

  async function toggle(weekday: number) {
    const isOpen = !days.has(weekday);
    const next = new Set(days);
    if (isOpen) next.add(weekday);
    else next.delete(weekday);
    setDays(next);
    setError("");
    const saved = await saveStudioWeekday(weekday, isOpen);
    if (saved.error) {
      setDays(new Set(days));
      setError(saved.error);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-1.5">
        {WEEKDAYS.map((day) => (
          <button
            key={day.n}
            type="button"
            aria-pressed={days.has(day.n)}
            onClick={() => toggle(day.n)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${days.has(day.n) ? "border-neon bg-neon-soft text-neon-deep" : "border-black/10 text-black/40"}`}
          >
            {day.label}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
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
          <input id="direct_phone" name="phone" type="tel" className="input" placeholder="05xx xxx xx xx veya +49 …" />
        </div>
        <div>
          <label className="label" htmlFor="direct_email">E-posta (isteğe bağlı)</label>
          <input id="direct_email" name="email" type="email" className="input" placeholder="Yoksa boş bırak, telefonla girer" />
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
  email: string | null;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex min-w-56 flex-col items-start gap-2">
      <input type="hidden" name="application_id" value={applicationId} />
      <input name="email" type="email" defaultValue={email ?? ""} aria-label="Giriş e-postası" placeholder="E-posta yoksa boş, telefonla girer" className="input w-full py-1.5 text-xs" />
      <div className="flex items-center gap-2">
        <input name="password" type="text" placeholder="Boşsa otomatik" title="Boş bırakırsan şifre, ismin ilk harfi, soyadı ve telefonun son 2 hanesi olur." className="input w-36 py-1.5" />
        <button disabled={pending} className="btn-neon px-3 py-1.5 text-xs">{pending ? "…" : "Hesabı aç"}</button>
      </div>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
      {state?.message && <span className="text-xs text-green-700">{state.message}</span>}
    </form>
  );
}
