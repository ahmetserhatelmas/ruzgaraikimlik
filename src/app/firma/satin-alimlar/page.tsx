import { PageHeader, Stat } from "@/components/dashboard-shell";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import type { Purchase } from "@/lib/types";

export const instant = false;

export default async function CompanyPurchasesPage() {
  const { supabase, user } = await requireRole("company");
  const { data } = await supabase
    .from("purchases")
    .select("*")
    .eq("company_id", user.id)
    .order("created_at", { ascending: false })
    .returns<Purchase[]>();
  const list = data ?? [];
  const thumbs = await signedPhotoUrls([...new Set(list.map((p) => p.photo_path))]);
  const now = new Date();

  return (
    <>
      <PageHeader title="Satın alınanlar" desc="Tüm lisans sözleşmeleriniz, süreleri ve yasaklarıyla." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Aktif lisans" value={String(list.filter((p) => new Date(p.ends_at) > now).length)} accent />
        <Stat label="Toplam sözleşme" value={String(list.length)} />
        <Stat label="Toplam harcama" value={formatTL(list.reduce((s, p) => s + Number(p.total_price), 0))} />
      </div>
      <PurchaseTable purchases={list} perspective="company" thumbs={thumbs} />
    </>
  );
}
