import Link from "next/link";
import { Ban, Flame, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard-shell";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { ageFrom, formatTL, GENDER_LABEL } from "@/lib/format";
import { RESTRICTIONS, restrictionLabel } from "@/lib/restrictions";
import type { Talent, TalentPhoto } from "@/lib/types";

export const instant = false;

type Row = Talent & { talent_photos: TalentPhoto[] };

const SORTS = {
  yeni: "En yeni",
  populer: "En çok tercih edilen",
  fiyat_artan: "Fiyat: düşükten yükseğe",
  fiyat_azalan: "Fiyat: yüksekten düşüğe",
} as const;

export default async function CatalogPage({ searchParams }: PageProps<"/firma">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const sort = (get("sirala") in SORTS ? get("sirala") : "yeni") as keyof typeof SORTS;

  const { supabase } = await requireRole("company");

  let query = supabase
    .from("talents")
    .select("*, talent_photos(*)")
    .eq("status", "active")
    .order("created_at", { ascending: false });
  if (get("q")) query = query.ilike("display_name", `%${get("q")}%`);
  if (get("cinsiyet")) query = query.eq("gender", get("cinsiyet"));
  if (get("sehir")) query = query.ilike("city", `%${get("sehir")}%`);
  if (get("serbest")) query = query.not("restrictions", "cs", `{${get("serbest")}}`);

  const [{ data }, { data: sales }] = await Promise.all([
    query.returns<Row[]>(),
    supabase.rpc("talent_sales_counts"),
  ]);

  const salesMap = new Map(
    ((sales ?? []) as { talent_id: string; sales: number }[]).map((s) => [s.talent_id, Number(s.sales)]),
  );
  const minAge = parseInt(get("yas_min"), 10);
  const maxAge = parseInt(get("yas_max"), 10);

  const rows = (data ?? [])
    .map((t) => {
      const photos = t.talent_photos.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
      return {
        ...t,
        photos,
        minPrice: photos.length ? Math.min(...photos.map((p) => Number(p.price))) : 0,
        sales: salesMap.get(t.id) ?? 0,
        age: ageFrom(t.birth_year),
      };
    })
    .filter((t) => t.photos.length > 0)
    .filter((t) => (Number.isFinite(minAge) ? (t.age ?? 0) >= minAge : true))
    .filter((t) => (Number.isFinite(maxAge) ? (t.age ?? 999) <= maxAge : true));

  if (sort === "populer") rows.sort((a, b) => b.sales - a.sales);
  if (sort === "fiyat_artan") rows.sort((a, b) => a.minPrice - b.minPrice);
  if (sort === "fiyat_azalan") rows.sort((a, b) => b.minPrice - a.minPrice);

  const urls = await signedPhotoUrls(rows.map((r) => r.photos[0].storage_path));

  return (
    <>
      <PageHeader title="Cast kataloğu" desc={`${rows.length} oyuncu lisanslamaya hazır`} />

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
        <input name="sehir" defaultValue={get("sehir")} placeholder="Şehir" className="input" />
        <input name="yas_min" type="number" defaultValue={get("yas_min")} placeholder="Yaş min" className="input" />
        <input name="yas_max" type="number" defaultValue={get("yas_max")} placeholder="Yaş max" className="input" />
        <select name="serbest" defaultValue={get("serbest")} className="input" title="Bu kullanıma izin verenler">
          <option value="">Kullanım izni: hepsi</option>
          {RESTRICTIONS.map((r) => (
            <option key={r.code} value={r.code}>İzinli: {r.label}</option>
          ))}
        </select>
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((t, i) => (
            <Link
              key={t.id}
              href={`/firma/oyuncu/${t.id}`}
              className="group overflow-hidden rounded-3xl border border-black/[0.07] bg-white transition hover:-translate-y-1 hover:border-neon/40 hover:shadow-[0_20px_50px_-20px_rgb(176_38_255/0.45)]"
            >
              <div className="relative">
                <img src={urls[t.photos[0].storage_path]} alt={t.display_name} className="aspect-[3/4] w-full bg-neon-soft object-cover transition duration-500 group-hover:scale-[1.03]" />
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[11px] font-semibold backdrop-blur">
                  #{String(i + 1).padStart(2, "0")}
                </span>
                {t.sales > 0 && (
                  <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-neon px-2.5 py-1 text-[11px] font-semibold text-white">
                    <Flame className="size-3" /> {t.sales} lisans
                  </span>
                )}
                <span className="absolute right-3 bottom-3 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] text-white backdrop-blur">
                  {t.photos.length} fotoğraf
                </span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display font-bold">{t.display_name}</div>
                    <div className="text-xs text-black/50">
                      {[t.age && `${t.age} yaş`, t.gender && GENDER_LABEL[t.gender], t.city, t.height_cm && `${t.height_cm} cm`].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-black/40 uppercase">başlangıç</div>
                    <div className="font-display font-bold text-neon">{formatTL(t.minPrice)}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {t.restrictions.slice(0, 3).map((r) => (
                    <span key={r} className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> {restrictionLabel(r)}</span>
                  ))}
                  {t.restrictions.length > 3 && <span className="chip px-2 py-0.5 text-[10px]">+{t.restrictions.length - 3} yasak</span>}
                  {t.restrictions.length === 0 && <span className="chip border-green-200 bg-green-50 px-2 py-0.5 text-[10px] text-green-700">Yasak yok</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
