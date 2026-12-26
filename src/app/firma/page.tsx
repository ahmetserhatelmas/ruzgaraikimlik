import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard-shell";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { catalogThumb } from "@/lib/thumb";
import { ageFrom, formatTL, GENDER_LABEL } from "@/lib/format";
import { FIGURAN_PICKED_PRICE, FIGURAN_PRICE } from "@/lib/pricing";
import { NATIONALITIES, nationalityOf } from "@/lib/nationalities";
import { RESTRICTIONS } from "@/lib/restrictions";
import type { Talent, TalentPhoto } from "@/lib/types";
import { CatalogGrid } from "./catalog-grid";
import { PermissionFilter } from "./permission-filter";

export const instant = false;

type Row = Talent & { talent_photos: TalentPhoto[] };

const SORTS = {
  yeni: "En yeni",
  populer: "En çok tercih edilen",
  fiyat_artan: "Oyuncu tabanı: düşükten yükseğe",
  fiyat_azalan: "Oyuncu tabanı: yüksekten düşüğe",
} as const;

export default async function CatalogPage({ searchParams }: PageProps<"/firma">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const many = (k: string) => {
    const value = sp[k];
    const list = Array.isArray(value) ? value : value ? [value] : [];
    return list.filter((item): item is string => typeof item === "string");
  };
  const allowed = new Set<string>(RESTRICTIONS.map((item) => item.code));
  const serbest = [...new Set(many("serbest").filter((code) => allowed.has(code)))];
  const sort = (get("sirala") in SORTS ? get("sirala") : "yeni") as keyof typeof SORTS;

  const { supabase, user, profile } = await requireRole("company");
  const approved = await companyIsApproved(supabase, user.id, profile.role);

  let query = supabase
    .from("talents")
    .select("*, talent_photos(*)")
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (profile.role !== "admin") query = query.eq("is_test", false);
  if (get("q") && approved) query = query.ilike("display_name", `%${get("q")}%`);
  if (get("cinsiyet")) query = query.eq("gender", get("cinsiyet"));
  const uyruk = nationalityOf(get("uyruk"));
  if (approved && uyruk) query = query.eq("nationality", uyruk);
  if (approved && serbest.length) query = query.not("restrictions", "ov", `{${serbest.join(",")}}`);

  const [{ data }, { data: sales }, { data: mine }, { data: carted }] = await Promise.all([
    query.returns<Row[]>(),
    supabase.rpc("talent_sales_counts"),
    approved
      ? supabase.from("purchases").select("talent_id").eq("company_id", user.id)
      : Promise.resolve({ data: [] as { talent_id: string | null }[] }),
    approved
      ? supabase.from("cart_lines").select("talent_id").eq("company_id", user.id).eq("kind", "picked")
      : Promise.resolve({ data: [] as { talent_id: string | null }[] }),
  ]);
  const owned = new Set((mine ?? []).map((p) => p.talent_id).filter((id): id is string => Boolean(id)));
  const inCartIds = (carted ?? []).map((row) => row.talent_id).filter((id): id is string => Boolean(id));

  const salesMap = new Map(
    ((sales ?? []) as { talent_id: string; sales: number }[]).map((s) => [s.talent_id, Number(s.sales)]),
  );
  const minAge = parseInt(get("yas_min"), 10);
  const maxAge = parseInt(get("yas_max"), 10);

  const q = get("q").toLocaleLowerCase("tr");
  const rows = (data ?? [])
    .map((t) => {
      const photos = t.talent_photos.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
      const cover = photos.find((p) => !p.is_collage) ?? photos[0];
      const [firstName, ...rest] = t.display_name.trim().split(/\s+/);
      return {
        ...t,
        photos,
        cover,
        firstName: firstName || t.display_name,
        surname: rest.join(" "),
        minPrice: photos.length ? Math.min(...photos.map((p) => Number(p.price))) : 0,
        sales: salesMap.get(t.id) ?? 0,
        age: ageFrom(t.birth_year),
      };
    })
    .filter((t) => t.photos.length > 0)
    .filter((t) => (approved && Number.isFinite(minAge) ? (t.age ?? 0) >= minAge : true))
    .filter((t) => (approved && Number.isFinite(maxAge) ? (t.age ?? 999) <= maxAge : true))
    .filter((t) => (!approved && q ? t.firstName.toLocaleLowerCase("tr").includes(q) : true));

  if (sort === "populer") rows.sort((a, b) => b.sales - a.sales);
  if (sort === "fiyat_artan") rows.sort((a, b) => a.minPrice - b.minPrice);
  if (sort === "fiyat_azalan") rows.sort((a, b) => b.minPrice - a.minPrice);

  return (
    <>
      <PageHeader
        title="Cast kataloğu"
        desc={
          approved
            ? `${rows.length} oyuncu lisanslamaya hazır. Seçerek figüran ${formatTL(FIGURAN_PICKED_PRICE)}.`
            : "Hesabınız onay bekliyor. Fotoğraf, ad ve fiyat görünür; detay için onay gerekir."
        }
      >
        {approved && (
          <Link href="/firma/toplu" className="btn-neon">
            Rastgele toplu · kişi başı {formatTL(FIGURAN_PRICE)}
            <ArrowRight className="size-4" />
          </Link>
        )}
      </PageHeader>
      {!approved && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Satın alım yapabilmeniz için hesabınızın onaylanması gerekmektedir.
        </div>
      )}

      <form className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-black/30" />
          <input name="q" defaultValue={get("q")} placeholder="İsimle ara" className="input pl-10" />
        </div>
        <select name="cinsiyet" defaultValue={get("cinsiyet")} className="input">
          <option value="">Cinsiyet</option>
          <option value="kadin">Kadın</option>
          <option value="erkek">Erkek</option>
          <option value="diger">Diğer</option>
        </select>
        {approved && (
          <>
            <select name="uyruk" defaultValue={uyruk} className="input">
              <option value="">Uyruk · Hepsi</option>
              {NATIONALITIES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
            <input name="yas_min" type="number" defaultValue={get("yas_min")} placeholder="Yaş min" className="input" />
            <input name="yas_max" type="number" defaultValue={get("yas_max")} placeholder="Yaş max" className="input" />
            <PermissionFilter options={[...RESTRICTIONS]} selected={serbest} />
          </>
        )}
        <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
          <select name="sirala" defaultValue={sort} className="input">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="btn-neon shrink-0">Uygula</button>
        </div>
      </form>

      {rows.length === 0 ? (
        <div className="card py-16 text-center text-black/50">
          Filtrelere uygun oyuncu bulunamadı. <Link href="/firma" className="font-semibold text-neon">Filtreleri temizle</Link>
        </div>
      ) : (
        <CatalogGrid
          locked={!approved}
          inCartIds={inCartIds}
          cards={rows.map((t) => ({
            id: t.id,
            firstName: t.firstName,
            surname: approved ? t.surname : null,
            meta: approved
              ? [t.age && `${t.age} yaş`, t.gender && GENDER_LABEL[t.gender], t.nationality, t.city, t.height_cm && `${t.height_cm} cm`].filter(Boolean).join(" · ")
              : null,
            restrictions: approved ? t.restrictions : null,
            photoUrl: catalogThumb(t.cover.storage_path),
            photoId: t.cover.id,
            photoCount: t.photos.length,
            sales: t.sales,
            owned: owned.has(t.id),
          }))}
        />
      )}
    </>
  );
}
