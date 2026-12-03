import { PageHeader } from "@/components/dashboard-shell";
import { setCompanyApproval } from "@/app/admin/actions";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const instant = false;

type Row = {
  id: string;
  company_name: string;
  authorized_person: string | null;
  tax_number: string | null;
  approved: boolean;
  created_at: string;
  profiles: { email: string | null; full_name: string } | { email: string | null; full_name: string }[] | null;
};

export default async function CompaniesPage() {
  const { supabase } = await requireRole("admin");
  const { data, error } = await supabase
    .from("companies")
    .select("id, company_name, authorized_person, tax_number, approved, created_at, profiles(email, full_name)")
    .order("created_at", { ascending: false })
    .returns<Row[]>();

  return (
    <>
      <PageHeader title="Firmalar" desc="Yeni kayıtlar onaylanınca soyad, yasaklar ve satın alma açılır." />
      {error && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Onay kolonu henüz yok. Supabase SQL editöründe <span className="font-semibold">0003_company_approval.sql</span> dosyasını çalıştırın.
        </div>
      )}
      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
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
            {(data ?? []).map((c) => (
              <tr key={c.id}>
                <td className="p-4 font-semibold">
                  {c.company_name || "—"}
                  <div className="text-xs font-normal text-black/40">{(Array.isArray(c.profiles) ? c.profiles[0] : c.profiles)?.email}</div>
                </td>
                <td className="p-4">
                  {c.authorized_person || (Array.isArray(c.profiles) ? c.profiles[0] : c.profiles)?.full_name || "—"}
                  <div className="text-xs text-black/40">{c.tax_number}</div>
                </td>
                <td className="p-4">{formatDate(c.created_at)}</td>
                <td className="p-4">
                  <span className={`chip ${c.approved ? "border-green-200 bg-green-50 text-green-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
                    {c.approved ? "Onaylı" : "Onay bekliyor"}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <form action={setCompanyApproval}>
                    <input type="hidden" name="company_id" value={c.id} />
                    <input type="hidden" name="approved" value={c.approved ? "false" : "true"} />
                    <button className={c.approved ? "btn-ghost px-4 py-1.5 text-xs" : "btn-neon px-4 py-1.5 text-xs"}>
                      {c.approved ? "Onayı kaldır" : "Onayla"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {!data?.length && (
              <tr><td colSpan={5} className="p-8 text-center text-black/50">Firma yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
