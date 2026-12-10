import Link from "next/link";
import { PageHeader } from "@/components/dashboard-shell";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { filtersFromSearch } from "@/lib/figuran-filters";
import { countFiguran } from "@/lib/figuran-pool";
import { NATIONALITIES } from "@/lib/nationalities";
import { formatTL } from "@/lib/format";
import { FIGURAN_PRICE } from "@/lib/pricing";
import { RESTRICTIONS } from "@/lib/restrictions";
import { LiveBulk } from "./live-filters";

export const instant = false;

export default async function BulkFiguranPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const filters = filtersFromSearch(sp);
  const notice = typeof sp.hata === "string" ? sp.hata : "";
  const none = sp.yok === "1";
  const { supabase, user, profile } = await requireRole("company");
  const approved = await companyIsApproved(supabase, user.id, profile.role);
  const available = approved ? await countFiguran(user.id, filters) : 0;

  return (
    <>
      <PageHeader
        title="Toplu figüran"
        desc={`Kriteri girin, istediğiniz kadar kişiyi rastgele alın. Kişi başı ${formatTL(FIGURAN_PRICE)}, 1 yıl, yalnızca fotoğraflı figüran.`}
      >
        <Link href="/firma/sepet" className="btn-ghost">Sepete git</Link>
      </PageHeader>

      {!approved && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Toplu figüran alımı için hesabınızın onaylanması gerekir.
        </div>
      )}
      {notice === "onay" && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hesabınızın onaylı olması lazım.
        </div>
      )}
      {notice === "sepet" && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Sepete eklenemedi. Tekrar deneyin.
        </div>
      )}
      {none && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Bu kritere uyan figüran yok.
        </div>
      )}

      {approved && (
        <LiveBulk
          initial={filters}
          initialCount={available}
          nationalities={[...NATIONALITIES]}
          restrictions={[...RESTRICTIONS]}
        />
      )}
    </>
  );
}
