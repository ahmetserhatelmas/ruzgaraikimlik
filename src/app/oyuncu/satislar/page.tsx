import { PageHeader, Stat } from "@/components/dashboard-shell";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import type { Purchase } from "@/lib/types";

export const instant = false;

export default async function TalentSalesPage() {
  const { supabase, user } = await requireRole("talent");
  const { data } = await supabase
    .from("purchases")
    .select("*")
    .eq("talent_id", user.id)
    .order("created_at", { ascending: false })
    .returns<Purchase[]>();
  const list = data ?? [];
  const thumbs = await signedPhotoUrls([...new Set(list.map((p) => p.photo_path))]);
  const total = list.reduce((s, p) => s + Number(p.total_price), 0);
  const mine = list.reduce((s, p) => s + Number(p.talent_share), 0);

  return (
    <>
      <PageHeader title="Beni satın alanlar" desc="Yüzünü lisanslayan firmalar, projeler ve kazancın." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Toplam lisans bedeli" value={formatTL(total)} />
        <Stat label="Senin kazancın" value={formatTL(mine)} accent />
        <Stat label="Farklı firma" value={String(new Set(list.map((p) => p.company_name)).size)} />
      </div>
      <PurchaseTable purchases={list} perspective="talent" thumbs={thumbs} />
    </>
  );
}
