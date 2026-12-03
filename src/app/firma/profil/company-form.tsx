"use client";

import { useActionState } from "react";
import { updateCompany } from "../actions";
import { FormMessage } from "@/components/form-message";
import type { Company } from "@/lib/types";

export function CompanyForm({ company }: { company: Company }) {
  const [state, action, pending] = useActionState(updateCompany, undefined);
  const fields: ["company_name" | "authorized_person" | "tax_office" | "tax_number" | "website", string, boolean?][] = [
    ["company_name", "Firma unvanı", true],
    ["authorized_person", "Yetkili kişi"],
    ["tax_office", "Vergi dairesi"],
    ["tax_number", "Vergi numarası", true],
    ["website", "Web sitesi"],
  ];

  return (
    <form action={action} className="card max-w-2xl space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label, required]) => (
          <div key={name}>
            <label className="label">{label}</label>
            <input name={name} required={required} defaultValue={company[name] ?? ""} className="input" />
          </div>
        ))}
      </div>
      <div>
        <label className="label">Fatura adresi</label>
        <textarea name="address" rows={3} defaultValue={company.address ?? ""} className="input" />
      </div>
      <p className="text-xs text-black/40">Bu bilgiler satın alma anında sözleşmeye “lisans alan” olarak işlenir.</p>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}
