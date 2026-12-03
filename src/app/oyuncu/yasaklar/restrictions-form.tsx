"use client";

import { useActionState } from "react";
import { Ban } from "lucide-react";
import { updateRestrictions } from "../actions";
import { RESTRICTIONS } from "@/lib/restrictions";
import { FormMessage } from "@/components/form-message";

const INITIAL = { error: undefined as string | undefined, message: undefined as string | undefined };

export function RestrictionsForm({ selected, note }: { selected: string[]; note: string }) {
  const picked = Array.isArray(selected) ? selected : [];
  const [state, action, pending] = useActionState(updateRestrictions, INITIAL);

  return (
    <form action={action} className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {RESTRICTIONS.map((r) => (
          <label
            key={r.code}
            className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-black/10 bg-white p-4 transition has-checked:border-red-300 has-checked:bg-red-50"
          >
            <input type="checkbox" name="restrictions" value={r.code} defaultChecked={picked.includes(r.code)} className="peer sr-only" />
            <span className="grid size-9 place-items-center rounded-xl bg-black/5 text-black/30 transition peer-checked:bg-red-600 peer-checked:text-white">
              <Ban className="size-4" />
            </span>
            <span className="text-sm font-medium">{r.label}</span>
            <span className="ml-auto text-xs font-semibold text-black/30 peer-checked:text-red-600">
              <span className="group-has-checked:hidden">Serbest</span>
              <span className="hidden group-has-checked:inline">Yasak</span>
            </span>
          </label>
        ))}
      </div>
      <div>
        <label className="label" htmlFor="restrictions_note">Ek notlar / özel yasaklar</label>
        <textarea
          id="restrictions_note"
          name="restrictions_note"
          defaultValue={note}
          rows={3}
          className="input"
          placeholder="Örn. Rakip GSM operatörlerinin reklamlarında kullanılamaz."
        />
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Kaydediliyor…" : "Yasakları kaydet"}</button>
    </form>
  );
}
