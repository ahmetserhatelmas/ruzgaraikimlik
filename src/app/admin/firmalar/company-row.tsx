"use client";

import { useState } from "react";
import { setCompanyApproval } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { formatDate } from "@/lib/format";

export type CompanyRowData = {
  id: string;
  company_name: string;
  authorized_person: string | null;
  tax_office: string | null;
  tax_number: string | null;
  address: string | null;
  website: string | null;
  approved: boolean;
  is_test?: boolean;
  created_at: string;
  email: string | null;
  phone: string | null;
};

export function CompanyRow({ company }: { company: CompanyRowData }) {
  const [open, setOpen] = useState(false);
  const name = company.company_name || "Bu firma";
  const details = [
    ["Telefon", company.phone],
    ["E-posta", company.email],
    ["Yetkili", company.authorized_person],
    ["Vergi no", company.tax_number],
    ["Vergi dairesi", company.tax_office],
    ["Adres", company.address],
    ["Web", company.website],
  ];

  return (
    <>
      <tr>
        <td className="p-4 font-semibold">
          {company.company_name || "—"}
          <div className="text-xs font-normal text-black/40">{company.email}</div>
        </td>
        <td className="p-4">
          {company.authorized_person || "—"}
          <div className="text-xs text-black/40">{company.phone || "Telefon yok"}</div>
        </td>
        <td className="p-4">{formatDate(company.created_at)}</td>
        <td className="p-4">
          <span className={`chip ${company.approved ? "border-green-200 bg-green-50 text-green-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
            {company.approved ? "Onaylı" : "Onay bekliyor"}
          </span>
        </td>
        <td className="p-4 text-right">
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => setOpen((v) => !v)} className="btn-ghost px-4 py-1.5 text-xs">
              {open ? "Gizle" : "Detay"}
            </button>
            <ConfirmForm
              action={setCompanyApproval}
              fields={{ company_id: company.id, approved: company.approved ? "false" : "true" }}
              message={
                company.approved
                  ? `${name} firmasının onayını kaldırmak istediğinize emin misiniz?`
                  : `${name} firmasını onaylamak istediğinize emin misiniz?`
              }
              label={company.approved ? "Onayı kaldır" : "Onayla"}
              buttonClass={company.approved ? "btn-ghost px-4 py-1.5 text-xs" : "btn-neon px-4 py-1.5 text-xs"}
            />
          </div>
        </td>
      </tr>
      {open && (
        <tr className="bg-neon-soft/30">
          <td colSpan={5} className="px-4 py-4">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-semibold tracking-wide text-black/40 uppercase">{label}</dt>
                  <dd className="mt-1 text-sm">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
