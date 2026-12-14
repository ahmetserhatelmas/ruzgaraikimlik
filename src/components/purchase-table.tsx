import Link from "next/link";
import { formatDate, formatTL } from "@/lib/format";
import { LicenseDownloads } from "@/components/license-downloads";
import { isMediaLicense, usageLabel } from "@/lib/pricing";
import type { Purchase } from "@/lib/types";

/** Oyuncu, firma ve admin panellerinde ortak sözleşme listesi. */
export function PurchaseTable({
  purchases,
  perspective,
  thumbs,
  photoCounts,
  videoCounts,
  voiceCounts,
}: {
  purchases: Purchase[];
  perspective: "talent" | "company" | "admin";
  thumbs?: Record<string, string>;
  photoCounts?: Record<string, number>;
  videoCounts?: Record<string, number>;
  voiceCounts?: Record<string, number>;
}) {
  if (!purchases.length) {
    return <div className="card text-center text-black/50">Henüz kayıt yok.</div>;
  }
  const now = new Date();

  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b border-black/5 text-left text-xs tracking-wide text-black/40 uppercase">
          <tr>
            <th className="p-4">{perspective === "company" ? "Oyuncu" : perspective === "talent" ? "Firma" : "Taraflar"}</th>
            <th className="p-4">Proje / kullanım</th>
            <th className="p-4">Süre</th>
            <th className="p-4">Durum</th>
            <th className="p-4 text-right">{perspective === "talent" ? "Kazancın" : "Tutar"}</th>
            <th className="p-4" />
          </tr>
        </thead>
        <tbody className="divide-y divide-black/5">
          {purchases.map((p) => {
            const active = new Date(p.ends_at) > now;
            return (
              <tr key={p.id} className="hover:bg-neon-soft/30">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    {thumbs?.[p.photo_path] && (
                      <img src={thumbs[p.photo_path]} alt="" className="size-11 rounded-xl object-cover" />
                    )}
                    <div>
                      <div className="font-semibold">
                        {perspective === "company" ? p.talent_name : perspective === "talent" ? p.company_name : `${p.talent_name} → ${p.company_name}`}
                      </div>
                      <div className="font-mono text-xs text-black/40">{p.contract_no}</div>
                      {perspective === "company" && p.batch_id && (
                        <Link href={`/firma/satin-alimlar/toplu/${p.batch_id}`} className="text-xs font-semibold text-neon">Toplu alım</Link>
                      )}
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="font-medium">{p.project_name}</div>
                  <div className="text-xs text-black/40">{usageLabel(p.usage_type, p)}</div>
                </td>
                <td className="p-4">
                  <div>{p.duration_months} ay</div>
                  <div className="text-xs text-black/40">{formatDate(p.starts_at)} – {formatDate(p.ends_at)}</div>
                </td>
                <td className="p-4">
                  <span className={`chip ${active ? "border-green-200 bg-green-50 text-green-700" : "text-black/40"}`}>
                    {active ? "● Aktif" : "Süresi doldu"}
                  </span>
                </td>
                <td className="p-4 text-right font-semibold">
                  {perspective === "talent" ? (
                    <span className="text-neon">+{formatTL(p.talent_share)}</span>
                  ) : perspective === "admin" ? (
                    <>
                      {formatTL(p.total_price)}
                      <div className="text-xs font-normal text-black/40">Ajans: {formatTL(p.agency_share)}</div>
                    </>
                  ) : (
                    formatTL(p.total_price)
                  )}
                </td>
                <td className="p-4 text-right">
                  <div className="flex flex-col items-end gap-2">
                    <Link href={`/sozlesme/${p.id}`} className="btn-ghost px-4 py-1.5 text-xs">Sözleşme</Link>
                    {perspective === "company" && isMediaLicense(p) && active && (
                      <LicenseDownloads
                        purchaseId={p.id}
                        photoCount={photoCounts?.[p.id]}
                        videoCount={videoCounts?.[p.id] ?? 1}
                        voiceCount={voiceCounts?.[p.id] ?? 1}
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
