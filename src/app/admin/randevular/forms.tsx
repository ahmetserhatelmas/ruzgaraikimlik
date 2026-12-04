"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import type { FormState } from "@/app/(auth)/actions";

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

export function AccountForm({
  action,
  applicationId,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  applicationId: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="application_id" value={applicationId} />
      <input name="password" type="text" required minLength={8} placeholder="Şifre" className="input w-36 py-1.5" />
      <button disabled={pending} className="btn-neon px-3 py-1.5 text-xs">{pending ? "…" : "Hesabı aç"}</button>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
      {state?.message && <span className="text-xs text-green-700">{state.message}</span>}
    </form>
  );
}
