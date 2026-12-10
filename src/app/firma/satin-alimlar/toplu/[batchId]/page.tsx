import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTL } from "@/lib/format";
import { FIGURAN_PRICE } from "@/lib/pricing";
import { catalogThumb } from "@/lib/thumb";
import type { Purchase } from "@/lib/types";

export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BatchPurchasePage({
  params,
  searchParams,
}: {
  params: Promise<{ batchId: string }>;
  searchParams: Promise<{ yeni?: string | string[] }>;
}) {
  const [{ batchId }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(batchId)) notFound();
  const { supabase, user } = await requireRole("company");
  const { data } = await supabase
    .from("purchases")
    .select("*")
    .eq("company_id", user.id)
    .eq("batch_id", batchId)
    .order("talent_name", { ascending: true })
    .returns<Purchase[]>();
  const list = data ?? [];
  if (!list.length) notFound();
  const total = list.reduce((sum, purchase) => sum + Number(purchase.total_price), 0);
  const fresh = typeof sp.yeni === "string";

  return (
    <>
      <PageHeader
        title="Toplu alım"
        desc={`${list.length} sözleşme · ${list[0].project_name} · ${formatDate(list[0].created_at)}`}
      >
        <Link href="/firma/satin-alimlar" className="btn-ghost">Satın alınanlar</Link>
      </PageHeader>

      {fresh && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
          <CheckCircle2 className="size-5 shrink-0" />
          Satın alma tamamlandı. {formatTL(total)} tek seferde alındı. Her oyuncunun sözleşmesi ayrı.
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-black/50">{list.length} oyuncu, toplam {formatTL(total)}</p>
        <div className="font-display text-3xl font-bold text-neon">{formatTL(total)}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((purchase) => {
          const random = Math.round(Number(purchase.unit_price)) === FIGURAN_PRICE;
          return (
            <article key={purchase.id} className="overflow-hidden rounded-3xl border border-black/[0.07] bg-white">
              <img src={catalogThumb(purchase.photo_path)} alt="" className="aspect-[3/4] w-full object-cover" />
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold">{purchase.talent_name}</h2>
                    <p className="font-mono text-[11px] text-black/40">{purchase.contract_no}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-black/40 uppercase">{random ? "Rastgele" : "Seçerek"}</div>
                    <div className="font-semibold text-neon">{formatTL(Number(purchase.total_price))}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link href={`/sozlesme/${purchase.id}`} className="btn-ghost flex-1 px-3 py-1.5 text-xs">Sözleşme</Link>
                  {purchase.talent_id && (
                    <Link href={`/firma/oyuncu/${purchase.talent_id}`} className="btn-ghost flex-1 px-3 py-1.5 text-xs">Profil</Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
