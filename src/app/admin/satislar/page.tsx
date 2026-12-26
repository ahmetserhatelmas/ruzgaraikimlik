import { PageHeader, Stat } from "@/components/dashboard-shell";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import { realPurchasesOnly } from "@/lib/real-purchases";
import type { Purchase } from "@/lib/types";

export const instant = false;

export default async function AdminSalesPage() {
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("purchases").select("*").order("created_at", { ascending: false }).returns<Purchase[]>();
  const list = await realPurchasesOnly(supabase, data ?? []);
  const sum = (k: "total_price" | "talent_share" | "agency_share") => list.reduce((s, p) => s + Number(p[k]), 0);

  return (
    <>
      <PageHeader title="Satışlar & gelir" desc="Tüm lisans sözleşmeleri ve gelir dağılımı." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Toplam ciro" value={formatTL(sum("total_price"))} />
        <Stat label="Oyuncu kazançları" value={formatTL(sum("talent_share"))} />
        <Stat label="Ajans geliri" value={formatTL(sum("agency_share"))} accent />
      </div>
      <PurchaseTable purchases={list} perspective="admin" />
    </>
  );
}
