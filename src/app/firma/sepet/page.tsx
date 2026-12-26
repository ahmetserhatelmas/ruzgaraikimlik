import Link from "next/link";
import { Ban } from "lucide-react";
import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import { catalogThumb } from "@/lib/thumb";
import { FIGURAN_PICKED_PRICE, FIGURAN_PRICE } from "@/lib/pricing";
import { restrictionLabel } from "@/lib/restrictions";
import { loadCart } from "@/lib/figuran-pool";
import { CheckoutForm } from "./checkout-form";
import { RemoveLineButton } from "./remove-button";

export const instant = false;

export default async function CartPage() {
  const { user } = await requireRole("company");
  const cart = await loadCart(user.id);
  const blind = cart.blind;
  const ready = cart.picked.filter((line) => line.available && line.photoId);
  const blocked = cart.picked.some((line) => !line.available || !line.photoId);
  const blindPeople = blind?.count ?? 0;
  const blindTotal = blindPeople * FIGURAN_PRICE;
  const pickedTotal = ready.length * FIGURAN_PICKED_PRICE;

  return (
    <>
      <PageHeader title="Sepet" desc={`Rastgele figüran kişi başı ${formatTL(FIGURAN_PRICE)}. Seçerek eklenenler kişi başı ${formatTL(FIGURAN_PICKED_PRICE)}.`}>
        <Link href="/firma/toplu" className="btn-ghost">Toplu figüran</Link>
      </PageHeader>

      {!blind && cart.picked.length === 0 ? (
        <div className="card py-16 text-center text-black/50">
          Sepet boş.{" "}
          <Link href="/firma/toplu" className="font-semibold text-neon">Rastgele toplu al</Link>
          {" veya "}
          <Link href="/firma" className="font-semibold text-neon">katalogdan seç</Link>.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            {blind && (
              <section className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold tracking-wide text-black/40 uppercase">Rastgele figüran</div>
                    <h2 className="mt-1 font-display text-2xl font-bold">{blind.count} kişi</h2>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-black/40">Kişi başı {formatTL(FIGURAN_PRICE)}</div>
                    <div className="font-display text-2xl font-bold text-neon">{formatTL(blind.count * FIGURAN_PRICE)}</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {blind.chips.map((chip) => (
                    <span key={chip} className="chip">{chip}</span>
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-black/60">
                  {blind.count > 0
                    ? "İsim ve fotoğraf satın alma tamamlanınca açılır. Kişiler, kritere uyanlar arasından rastgele seçilir."
                    : "Şu an bu kritere uyan figüran yok."}
                  {blind.available < blind.requested && blind.count > 0 && ` İstediğiniz ${blind.requested} kişiden ${blind.available} kişi uyuyor.`}
                </p>
                <RemoveLineButton lineId={blind.lineId} name="Rastgele figüran" label="Kriteri çıkar" />
              </section>
            )}

            {cart.picked.map((line) => (
              <article key={line.lineId} className="card flex gap-4">
                <Link href={`/firma/oyuncu/${line.talentId}`} className="shrink-0">
                  {line.photoPath ? (
                    <img src={catalogThumb(line.photoPath)} alt="" className="size-24 rounded-2xl object-cover" />
                  ) : (
                    <div className="size-24 rounded-2xl bg-neon-soft" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold">
                        <Link href={`/firma/oyuncu/${line.talentId}`} className="hover:text-neon">{line.name}</Link>
                      </h2>
                      {line.bought && <p className="text-[11px] font-semibold text-neon">Daha önce satın aldınız</p>}
                      <p className="text-sm text-black/50">{line.meta}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-black/40 uppercase">Seçerek</div>
                      <div className="font-display font-bold text-neon">{formatTL(FIGURAN_PICKED_PRICE)}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {line.restrictions.slice(0, 3).map((code) => (
                      <span key={code} className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> {restrictionLabel(code)}</span>
                    ))}
                  </div>
                  <RemoveLineButton lineId={line.lineId} name={line.name} />
                </div>
              </article>
            ))}
          </div>

          <div className="space-y-4">
            {blind && blindPeople > 0 && (
              <CheckoutForm
                scope="blind"
                title="Rastgele figüran"
                total={blindTotal}
                people={blindPeople}
                blindCount={blindPeople}
                note="Yalnızca rastgele kişiler alınır. Daha önce satın aldıklarınız denk gelirse yine seçilir. Sepette seçerek bekleyenler bu alıma girmez."
              />
            )}
            {cart.picked.length > 0 && (
              <CheckoutForm
                scope="picked"
                title="Seçerek"
                total={blocked ? 0 : pickedTotal}
                people={blocked ? 0 : ready.length}
                blindCount={0}
                disabled={blocked}
                note="Yalnızca seçtiğiniz kişiler alınır. Her oyuncu için ayrı sözleşme oluşur."
              >
                {ready.map((line) => (
                  <input key={line.lineId} type="hidden" name="picked_id" value={line.lineId} />
                ))}
                {blocked && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Satışta olmayan oyuncuyu sepetten çıkarın.
                  </p>
                )}
              </CheckoutForm>
            )}
          </div>
        </div>
      )}
    </>
  );
}
