import Link from "next/link";
import { PageHeader, Stat } from "@/components/dashboard-shell";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { licensePhotoPaths } from "@/lib/license-photos";
import { formatDate, formatTL } from "@/lib/format";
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
  const talentIds = [...new Set(list.map((p) => p.talent_id).filter((id): id is string => Boolean(id)))];
  const { data: photoRows } = talentIds.length
    ? await supabase
        .from("talent_photos")
        .select("talent_id, storage_path, sort_order, created_at")
        .in("talent_id", talentIds)
        .eq("is_active", true)
    : { data: [] };
  const photosByTalent = new Map<string, { storage_path: string; sort_order: number; created_at: string }[]>();
  for (const row of photoRows ?? []) {
    const rows = photosByTalent.get(row.talent_id) ?? [];
    rows.push(row);
    photosByTalent.set(row.talent_id, rows);
  }
  const photoCounts = Object.fromEntries(
    list.map((p) => [p.id, licensePhotoPaths(photosByTalent.get(p.talent_id ?? "") ?? [], p.photo_path).length]),
  );
  const { data: mediaRows } = talentIds.length
    ? await supabase.from("talent_videos").select("talent_id, kind").in("talent_id", talentIds)
    : { data: [] as { talent_id: string; kind: string }[] };
  const videosByTalent = new Map<string, number>();
  const voicesByTalent = new Map<string, number>();
  for (const row of mediaRows ?? []) {
    const bucket = row.kind === "voice" ? voicesByTalent : videosByTalent;
    bucket.set(row.talent_id, (bucket.get(row.talent_id) ?? 0) + 1);
  }
  const videoCounts = Object.fromEntries(list.map((p) => [p.id, videosByTalent.get(p.talent_id ?? "") ?? 0]));
  const voiceCounts = Object.fromEntries(list.map((p) => [p.id, voicesByTalent.get(p.talent_id ?? "") ?? 0]));
  const now = new Date();
  const batches: { id: string; rows: Purchase[] }[] = [];
  const seen = new Map<string, Purchase[]>();
  for (const purchase of list) {
    if (!purchase.batch_id) continue;
    const rows = seen.get(purchase.batch_id);
    if (rows) rows.push(purchase);
    else {
      const created = [purchase];
      seen.set(purchase.batch_id, created);
      batches.push({ id: purchase.batch_id, rows: created });
    }
  }

  return (
    <>
      <PageHeader title="Satın alınanlar" desc="Tüm lisans sözleşmeleriniz, süreleri ve yasaklarıyla." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Aktif lisans" value={String(list.filter((p) => new Date(p.ends_at) > now).length)} accent />
        <Stat label="Toplam sözleşme" value={String(list.length)} />
        <Stat label="Toplam harcama" value={formatTL(list.reduce((s, p) => s + Number(p.total_price), 0))} />
      </div>
      {batches.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl font-bold">Toplu alımlar</h2>
          <div className="grid gap-3">
            {batches.map((batch) => (
              <Link key={batch.id} href={`/firma/satin-alimlar/toplu/${batch.id}`} className="card flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold">{batch.rows[0].project_name}</div>
                  <div className="text-sm text-black/50">{batch.rows.length} sözleşme · {formatDate(batch.rows[0].created_at)}</div>
                </div>
                <div className="font-display text-2xl font-bold text-neon">
                  {formatTL(batch.rows.reduce((sum, purchase) => sum + Number(purchase.total_price), 0))}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Sözleşmeler</h2>
        <span className="text-sm font-semibold text-black/45">Toplam {list.length} sözleşme</span>
      </div>
      <PurchaseTable purchases={list} perspective="company" thumbs={thumbs} photoCounts={photoCounts} videoCounts={videoCounts} voiceCounts={voiceCounts} />
    </>
  );
}
