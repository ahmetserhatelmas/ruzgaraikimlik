import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { CompanyRow, type CompanyRowData } from "./company-row";

export const instant = false;

type Row = {
  id: string;
  company_name: string;
  authorized_person: string | null;
  tax_office: string | null;
  tax_number: string | null;
  address: string | null;
  website: string | null;
  approved: boolean;
  is_test: boolean;
  created_at: string;
  profiles: { email: string | null; phone: string | null } | { email: string | null; phone: string | null }[] | null;
};

function CompanyTable({ rows }: { rows: CompanyRowData[] }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b border-black/5 text-left text-xs tracking-wide text-black/40 uppercase">
          <tr>
            <th className="p-4">Firma</th>
            <th className="p-4">Yetkili</th>
            <th className="p-4">Kayıt</th>
            <th className="p-4">Durum</th>
            <th className="p-4" />
          </tr>
        </thead>
        <tbody className="divide-y divide-black/5">
          {rows.map((c) => <CompanyRow key={c.id} company={c} />)}
          {!rows.length && (
            <tr><td colSpan={5} className="p-8 text-center text-black/50">Firma yok.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default async function CompaniesPage() {
  const { supabase } = await requireRole("admin");
  const { data, error } = await supabase
    .from("companies")
    .select("id, company_name, authorized_person, tax_office, tax_number, address, website, approved, is_test, created_at, profiles(email, phone)")
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  const rows: CompanyRowData[] = (data ?? []).map((c) => {
    const profile = Array.isArray(c.profiles) ? c.profiles[0] : c.profiles;
    return {
      id: c.id,
      company_name: c.company_name,
      authorized_person: c.authorized_person,
      tax_office: c.tax_office,
      tax_number: c.tax_number,
      address: c.address,
      website: c.website,
      approved: c.approved,
      is_test: Boolean(c.is_test),
      created_at: c.created_at,
      email: profile?.email ?? null,
      phone: profile?.phone ?? null,
    };
  });

  return (
    <>
      <PageHeader title="Firmalar" desc="Yeni kayıtlar onaylanınca soyad, yasaklar ve satın alma açılır." />
      {error && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Onay kolonu henüz yok. Supabase SQL editöründe <span className="font-semibold">0003_company_approval.sql</span> dosyasını çalıştırın.
        </div>
      )}
      <CompanyTable rows={rows.filter((c) => !c.is_test)} />

      {rows.some((c) => c.is_test) && (
        <details className="mt-8">
          <summary className="cursor-pointer font-display text-lg font-bold">Test firmaları ({rows.filter((c) => c.is_test).length})</summary>
          <div className="mt-3">
            <CompanyTable rows={rows.filter((c) => c.is_test)} />
          </div>
        </details>
      )}
    </>
  );
}
