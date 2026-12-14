import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Ban, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/logo";
import { getSession, HOME_BY_ROLE, signedPhotoUrls } from "@/lib/auth";
import { formatDate, formatDateTime, formatTL } from "@/lib/format";
import { LicenseDownloads } from "@/components/license-downloads";
import { ZoomablePhoto } from "@/components/photo-lightbox";
import { licensePhotoPaths } from "@/lib/license-photos";
import { isMediaLicense, usageLabel } from "@/lib/pricing";
import { restrictionLabel } from "@/lib/restrictions";
import type { Purchase } from "@/lib/types";
import { PrintButton } from "./print-button";

export const instant = false;

export default async function ContractPage({ params, searchParams }: PageProps<"/sozlesme/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase, profile } = await getSession();
  if (!profile) redirect("/giris");

  const { data: p } = await supabase.from("purchases").select("*").eq("id", id).maybeSingle<Purchase>();
  if (!p) notFound();

  const { data: photoRows } = p.talent_id
    ? await supabase
        .from("talent_photos")
        .select("storage_path, sort_order, created_at")
        .eq("talent_id", p.talent_id)
        .eq("is_active", true)
    : { data: [] };
  const photoPaths = licensePhotoPaths(photoRows ?? [], p.photo_path);
  const urls = await signedPhotoUrls(photoPaths);
  const shots = photoPaths.flatMap((path) => (urls[path] ? [{ src: urls[path], alt: "Lisanslanan görüntü" }] : []));
  const { data: mediaRows } = p.talent_id
    ? await supabase.from("talent_videos").select("kind").eq("talent_id", p.talent_id)
    : { data: [] as { kind: string }[] };
  const videoCount = (mediaRows ?? []).filter((row) => row.kind === "video").length;
  const voiceCount = (mediaRows ?? []).filter((row) => row.kind === "voice").length;
  const media = isMediaLicense(p);
  const usageName = usageLabel(p.usage_type, p);
  const active = new Date(p.ends_at) > new Date();
  const back = profile.role === "company" ? "/firma/satin-alimlar" : profile.role === "talent" ? "/oyuncu/satislar" : "/admin/satislar";

  return (
    <div className="min-h-screen bg-[#faf9fc] px-5 py-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={back ?? HOME_BY_ROLE[profile.role]} className="btn-ghost">
            <ArrowLeft className="size-4" /> Geri dön
          </Link>
          <PrintButton />
        </div>

        {sp.yeni && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800 print:hidden">
            <CheckCircle2 className="size-5" /> Satın alma tamamlandı. Lisans sözleşmeniz oluşturuldu ve “Satın alınanlar” sayfanıza eklendi.
          </div>
        )}

        <article className="rounded-3xl border border-black/5 bg-white p-8 shadow-sm sm:p-12 print:rounded-none print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-dashed border-black/10 pb-8">
            <div>
              <Logo />
              <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">Görüntü Lisans Sözleşmesi</h1>
              <p className="text-sm text-black/50">{media ? "Fotoğraf, video ve ses dosyası lisansıdır" : "AI figüran / AI oyuncu kullanım hakkı devri"}</p>
            </div>
            <div className="text-right">
              <div className="font-mono text-xs text-black/40">SÖZLEŞME NO</div>
              <div className="font-mono text-lg font-semibold">{p.contract_no}</div>
              {profile.role === "company" && p.batch_id && (
                <Link href={`/firma/satin-alimlar/toplu/${p.batch_id}`} className="mt-3 inline-block text-sm font-semibold text-neon print:hidden">
                  Toplu alım kaydı
                </Link>
              )}
              <span className={`chip mt-2 ${active ? "border-green-200 bg-green-50 text-green-700" : "text-black/50"}`}>
                {active ? "● Aktif" : "Süresi doldu"}
              </span>
            </div>
          </header>

          <section className="grid gap-8 py-8 sm:grid-cols-[1fr_180px]">
            <div className="grid gap-6 sm:grid-cols-2">
              <Party title="Lisans veren (oyuncu)" lines={[p.talent_name, "Rüzgar Ajans aracılığıyla"]} />
              <Party
                title="Lisans alan (firma)"
                lines={[p.company_name, p.company_tax_office && `${p.company_tax_office} V.D.`, p.company_tax_number && `VKN: ${p.company_tax_number}`, p.company_address].filter(Boolean) as string[]}
              />
              <Party title="Aracı / ajans" lines={["Rüzgar Ajans", "Beşiktaş, İstanbul"]} />
              <Party title="Düzenlenme" lines={[formatDateTime(p.created_at)]} />
            </div>
            {shots.length > 0 && (
              <figure className="space-y-3">
                {shots.map((shot, index) => (
                  <ZoomablePhoto
                    key={shot.src}
                    src={shot.src}
                    alt={shot.alt}
                    photos={shots}
                    index={index}
                    className="aspect-[3/4] w-full rounded-2xl bg-neon-soft object-contain"
                  />
                ))}
                <figcaption className="text-center text-xs text-black/40">
                  {shots.length > 1 ? "Lisans konusu görüntüler" : "Lisans konusu görüntü"}
                </figcaption>
              </figure>
            )}
          </section>

          <section className="grid grid-cols-2 gap-4 rounded-2xl bg-[#faf7ff] p-6 sm:grid-cols-4">
            <Fact k="Kullanım türü" v={usageName} />
            <Fact k="Proje" v={p.project_name} />
            <Fact k="Başlangıç" v={formatDate(p.starts_at)} />
            <Fact k="Bitiş" v={formatDate(p.ends_at)} />
            <Fact k="Süre" v={`${p.duration_months} ay`} />
            <Fact k="Lisans bedeli" v={formatTL(p.total_price)} />
            {profile.role !== "company" && <Fact k="Oyuncu payı" v={formatTL(p.talent_share)} />}
            {profile.role === "admin" && <Fact k="Ajans payı" v={formatTL(p.agency_share)} />}
          </section>

          {profile.role === "company" && media && active && (
            <section className="mt-6 print:hidden">
              <h2 className="font-display text-lg font-bold">Dosyalarınız</h2>
              <p className="mt-1 text-sm text-black/50">Bu lisans size özel. Fotoğrafları, videoları ve ses dosyalarını süre bitene kadar indirebilirsiniz.</p>
              <div className="mt-3">
                <LicenseDownloads purchaseId={p.id} photoCount={photoPaths.length} videoCount={videoCount} voiceCount={voiceCount} />
              </div>
            </section>
          )}

          <section className="mt-8 rounded-2xl border border-red-100 bg-red-50/60 p-6">
            <h2 className="font-display text-lg font-bold text-red-800">Kullanım yasakları</h2>
            <p className="mt-1 text-sm text-red-900/70">Lisanslanan görüntü aşağıdaki içeriklerde hiçbir şekilde kullanılamaz:</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {p.restrictions.length ? (
                p.restrictions.map((r) => <span key={r} className="chip-ban"><Ban className="size-3" /> {restrictionLabel(r)}</span>)
              ) : (
                <span className="text-sm text-black/60">Oyuncu tarafından belirlenmiş ek yasak bulunmamaktadır. Genel hükümler geçerlidir.</span>
              )}
            </div>
            {p.restrictions_note && <p className="mt-3 text-sm text-red-900/80"><b>Ek not:</b> {p.restrictions_note}</p>}
          </section>

          <section className="prose-sm mt-8 space-y-3 text-sm leading-relaxed text-black/70">
            <h2 className="font-display text-lg font-bold text-ink">Genel hükümler</h2>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Lisans alan, yukarıda belirtilen görüntüyü yalnızca belirtilen proje kapsamında ve {usageName} olarak, yapay zekâ destekli görsel/işitsel üretimlerde referans olarak kullanma hakkına sahiptir.</li>
              {media && <li>Lisans süresince fotoğraf, video ve ses dosyası yalnızca bu sözleşmeyi satın alan firmanın hesabından indirilebilir. Süre bitince indirme kapanır.</li>}
              <li>Lisans {formatDate(p.starts_at)} tarihinde başlar ve {formatDate(p.ends_at)} tarihinde sona erer. Süre sonunda yeni üretim yapılamaz; süre içinde yayınlanmış içeriklerin durumu taraflarca ayrıca belirlenir.</li>
              <li>Lisans münhasır değildir; oyuncu aynı görüntüyü başka firmalara da lisanslayabilir.</li>
              <li>Lisans alan, görüntüyü üçüncü kişilere devredemez, alt lisans veremez ve görüntüyü yapay zekâ modellerinin genel eğitimi amacıyla kullanamaz.</li>
              <li>Kullanım yasaklarına aykırı her kullanım sözleşmenin ihlali sayılır; lisans bedel iadesi yapılmaksızın derhal sona erer ve oyuncunun tazminat hakları saklıdır.</li>
              <li>Oyuncunun yasak listesinde bu sözleşmeden sonra yapılan değişiklikler, işbu sözleşmeyi etkilemez.</li>
              <li>Lisans bedelinin oyuncu ve Rüzgar Ajans arasındaki paylaşımı, oyuncu ile ajans arasındaki çerçeve sözleşmeye tabidir.</li>
              <li>Uyuşmazlıklarda İstanbul (Merkez) Mahkemeleri ve İcra Daireleri yetkilidir.</li>
            </ol>
          </section>

          <footer className="mt-10 grid gap-6 border-t border-dashed border-black/10 pt-8 text-sm sm:grid-cols-3">
            {[
              ["Lisans veren", "Islak imzalı çerçeve sözleşme ile ajansa yetki verildi"],
              ["Lisans alan", "Satın alma ile elektronik olarak onaylandı"],
              ["Rüzgar Ajans", "Aracı sıfatıyla düzenlendi"],
            ].map(([t, d]) => (
              <div key={t}>
                <div className="text-xs text-black/40 uppercase">{t}</div>
                <div className="mt-1 font-semibold text-neon-deep">{d}</div>
                <div className="text-xs text-black/40">{formatDateTime(p.created_at)}</div>
              </div>
            ))}
          </footer>
        </article>
      </div>
    </div>
  );
}

function Party({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div>
      <div className="text-xs font-semibold tracking-wide text-black/40 uppercase">{title}</div>
      {lines.map((l, i) => (
        <div key={i} className={i === 0 ? "mt-1 font-semibold" : "text-sm text-black/60"}>{l}</div>
      ))}
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="text-xs text-black/40">{k}</div>
      <div className="font-semibold">{v}</div>
    </div>
  );
}
