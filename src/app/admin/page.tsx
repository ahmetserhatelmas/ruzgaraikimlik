import Link from "next/link";
import { createTalentDirect, deleteTalentAccount } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { StatusSelect } from "@/app/admin/status-select";
import { DirectAccountForm } from "@/app/admin/randevular/forms";
import { PageHeader, Stat } from "@/components/dashboard-shell";
import { LoginSecret } from "@/components/login-secret";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTL } from "@/lib/format";
import { realPurchasesOnly } from "@/lib/real-purchases";
import type { Talent } from "@/lib/types";

export const instant = false;

function deleteMessage(name: string | null, sales: number) {
  const who = name || "Bu oyuncu";
  const base = `${who} hesabı silinsin mi? Giriş, profil, fotoğraflar ve videolar silinir. Bu işlem geri alınamaz.`;
  return sales > 0 ? `${base} Bu oyuncunun ${sales} satışı var; satış kayıtları durur.` : base;
}

const TABS = [
  { id: "", label: "Tümü" },
  { id: "pending", label: "Çekim / imza bekleyen" },
  { id: "active", label: "Aktif" },
  { id: "passive", label: "Pasif" },
  { id: "test", label: "Test hesapları" },
] as const;

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const durum = typeof sp.durum === "string" ? sp.durum : "";
  const { supabase } = await requireRole("admin");

  // Test hesapları yalnızca kendi sekmesinde görünür.
  let q = supabase
    .from("talents")
    .select("*, profiles(email, phone), talent_photos(count)")
    .eq("is_test", durum === "test")
    .order("created_at", { ascending: false });
  if (durum && durum !== "test") q = q.eq("status", durum);

  const [{ data: talents }, { data: sums }, { count: pendingCount }, { count: testCount }] = await Promise.all([
    q.returns<(Talent & { profiles: { email: string; phone: string | null }; talent_photos: { count: number }[] })[]>(),
    supabase.from("purchases").select("total_price, agency_share, talent_id, company_id"),
    supabase.from("talents").select("id", { count: "exact", head: true }).eq("status", "pending").eq("is_test", false),
    supabase.from("talents").select("id", { count: "exact", head: true }).eq("is_test", true),
  ]);

  const realSums = await realPurchasesOnly(supabase, sums ?? []);
  const revenue = realSums.reduce((s, p) => s + Number(p.total_price), 0);
  const agency = realSums.reduce((s, p) => s + Number(p.agency_share), 0);
  const ids = (talents ?? []).map((talent) => talent.id);
  const { data: sales } = ids.length ? await supabase.from("purchases").select("talent_id").in("talent_id", ids) : { data: [] };
  const salesById = new Map<string, number>();
  for (const row of sales ?? []) if (row.talent_id) salesById.set(row.talent_id, (salesById.get(row.talent_id) ?? 0) + 1);
  const { data: secrets } = ids.length
    ? await supabase.from("talent_passwords").select("talent_id, initial_password, password_changed_at").in("talent_id", ids)
    : { data: [] };
  const secretById = new Map((secrets ?? []).map((row) => [row.talent_id, row]));

  return (
    <>
      <PageHeader title="Oyuncular" desc={durum === "test" ? "Demo ve deneme hesapları. Gerçek başvurulardan ayrı durur." : "Başvuruları yönet, çekim sonrası fotoğraf yükle ve ıslak imzayı onayla."} />
      <div className="mb-8">
        <DirectAccountForm action={createTalentDirect} />
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <Stat label="Bekleyen başvuru" value={String(pendingCount ?? 0)} />
        <Stat label="Toplam satış" value={String(realSums.length)} />
        <Stat label="Toplam ciro" value={formatTL(revenue)} />
        <Stat label="Ajans geliri" value={formatTL(agency)} accent />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id ? `/admin?durum=${t.id}` : "/admin"}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${durum === t.id ? "bg-ink text-white" : "bg-white text-black/60 hover:text-neon"}`}
          >
            {t.id === "test" ? `${t.label} (${testCount ?? 0})` : t.label}
          </Link>
        ))}
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-black/5 text-left text-xs tracking-wide text-black/40 uppercase">
            <tr>
              <th className="p-4">Oyuncu</th>
              <th className="p-4">Dosya no</th>
              <th className="p-4">İletişim</th>
              <th className="p-4">Başvuru</th>
              <th className="p-4">Fotoğraf</th>
              <th className="p-4">Şifre</th>
              <th className="p-4">Durum</th>
              <th className="p-4" />
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {(talents ?? []).map((t) => (
              <tr key={t.id} className="hover:bg-neon-soft/30">
                <td className="p-4 font-semibold">
                  <Link href={`/admin/oyuncu/${t.id}`} className="hover:text-neon hover:underline">{t.display_name || "—"}</Link>
                  <div className="text-xs font-normal text-black/40">{t.city}</div>
                </td>
                <td className="p-4 font-mono text-xs">{t.contract_ref ?? "—"}</td>
                <td className="p-4">{t.profiles?.email ?? <span className="text-black/40">Telefonla giriş</span>}<div className="text-xs text-black/40">{t.profiles?.phone}</div></td>
                <td className="p-4">{formatDate(t.created_at)}</td>
                <td className="p-4">{t.talent_photos?.[0]?.count ?? 0}</td>
                <td className="p-4">
                  <LoginSecret
                    initialPassword={secretById.get(t.id)?.initial_password ?? null}
                    changedAt={secretById.get(t.id)?.password_changed_at ?? null}
                  />
                </td>
                <td className="p-4"><StatusSelect id={t.id} status={t.status} /></td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-1.5">
                    <Link href={`/admin/oyuncu/${t.id}`} className="btn-ghost px-4 py-1.5 text-xs">Yönet</Link>
                    <ConfirmForm
                      action={deleteTalentAccount}
                      fields={{ talent_id: t.id }}
                      message={deleteMessage(t.display_name, salesById.get(t.id) ?? 0)}
                      label="Sil"
                      pendingLabel="Siliniyor…"
                      buttonClass="btn-ghost px-4 py-1.5 text-xs hover:border-red-400 hover:text-red-600"
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!talents?.length && (
              <tr><td colSpan={8} className="p-8 text-center text-black/50">Kayıt yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
