"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { Ban, Flame } from "lucide-react";
import { addPickedToCart, removePickedTalent } from "@/app/firma/cart-actions";
import { FormMessage } from "@/components/form-message";
import { formatTL } from "@/lib/format";
import { FIGURAN_MONTHS, FIGURAN_PICKED_PRICE, licenseSpan } from "@/lib/pricing";
import { restrictionLabel } from "@/lib/restrictions";

export type CatalogCard = {
  id: string;
  photoId: string;
  firstName: string;
  surname: string | null;
  meta: string | null;
  restrictions: string[] | null;
  photoUrl: string;
  photoCount: number;
  sales: number;
  owned?: boolean;
};

export function CatalogGrid({ cards, locked, inCartIds = [] }: { cards: CatalogCard[]; locked: boolean; inCartIds?: string[] }) {
  const [open, setOpen] = useState(false);
  const [pull, setPull] = useState<CatalogCard | null>(null);
  const [pulling, startPull] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [held, setHeld] = useState<string[]>(inCartIds);
  const [state, addToCart, pending] = useActionState(addPickedToCart, undefined);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const inCartKey = inCartIds.join(",");

  useEffect(() => {
    setHeld(inCartKey ? inCartKey.split(",") : []);
  }, [inCartKey]);

  useEffect(() => {
    const ids = new Set(cards.map((card) => card.id));
    setSelected((current) => current.filter((id) => ids.has(id)));
  }, [cards]);

  useEffect(() => {
    if (!state?.message) return;
    const added = selectedRef.current;
    setHeld((current) => [...new Set([...current, ...added])]);
    setSelected([]);
  }, [state]);

  const inCart = new Set(held);

  function toggle(id: string) {
    if (inCart.has(id)) {
      setPull(cards.find((card) => card.id === id) ?? null);
      return;
    }
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function confirmPull() {
    if (!pull) return;
    const id = pull.id;
    startPull(async () => {
      await removePickedTalent(id);
      setHeld((current) => current.filter((item) => item !== id));
      setPull(null);
    });
  }

  const chosen = cards.filter((card) => selected.includes(card.id) && !inCart.has(card.id));

  return (
    <>
      <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${chosen.length ? "pb-24" : ""}`}>
        {cards.map((t, i) => {
          const parked = inCart.has(t.id);
          const body = <CardBody card={t} index={i} locked={locked} shiftBadge={!locked} inCart={parked} />;
          if (locked) {
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setOpen(true)}
                className="group overflow-hidden rounded-3xl border border-black/[0.07] bg-white text-left transition hover:-translate-y-1 hover:border-neon/40 hover:shadow-[0_20px_50px_-20px_rgb(176_38_255/0.45)]"
              >
                {body}
              </button>
            );
          }
          return (
            <div
              key={t.id}
              className={`group relative overflow-hidden rounded-3xl border bg-white transition hover:-translate-y-1 hover:shadow-[0_20px_50px_-20px_rgb(176_38_255/0.45)] ${parked || selected.includes(t.id) ? "border-neon" : "border-black/[0.07] hover:border-neon/40"}`}
            >
              <label className="absolute top-3 left-3 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-white shadow">
                <input
                  type="checkbox"
                  checked={parked || selected.includes(t.id)}
                  onChange={() => toggle(t.id)}
                  aria-label={parked ? `${t.firstName} sepette` : `${t.firstName} sepete ekle`}
                  className="size-4 accent-[#b026ff]"
                />
              </label>
              <Link href={`/firma/oyuncu/${t.id}`} className="block">
                {body}
              </Link>
            </div>
          );
        })}
      </div>

      {chosen.length > 0 && (
        <form action={addToCart} className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[min(640px,calc(100%-2rem))] flex-wrap items-center gap-3 rounded-3xl bg-ink px-4 py-3 text-white shadow-2xl">
          {chosen.map((card) => (
            <input key={card.id} type="hidden" name="pick" value={`${card.id}|${card.photoId}`} />
          ))}
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{chosen.length} figüran</div>
            <div className="text-xs text-white/60">Seçerek kişi başı {formatTL(FIGURAN_PICKED_PRICE)}</div>
          </div>
          {state?.error && <FormMessage state={state} />}
          <button disabled={pending} className="btn-neon shrink-0">
            {pending ? "Ekleniyor…" : "Sepete ekle"}
          </button>
        </form>
      )}

      {pull && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => !pulling && setPull(null)}>
          <div
            role="dialog"
            aria-labelledby="sepetten-cikar"
            className="card w-full max-w-md p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="sepetten-cikar" className="font-display text-2xl font-bold tracking-tight">
              {[pull.firstName, pull.surname].filter(Boolean).join(" ")} sepetten çıkarılsın mı?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-black/60">
              Emin misiniz? Tik kalkar ve bu kişi sepetten çıkar.
            </p>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn-ghost flex-1" disabled={pulling} onClick={() => setPull(null)}>
                Vazgeç
              </button>
              <button type="button" className="btn-danger flex-1" disabled={pulling} onClick={confirmPull}>
                {pulling ? "Çıkarılıyor…" : "Evet, çıkar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-labelledby="onay-baslik"
            className="card w-full max-w-md p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="onay-baslik" className="font-display text-2xl font-bold tracking-tight">
              Hesabınızın onaylı olması lazım
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-black/60">
              Oyuncu detayını, soyadını ve yasaklarını görmek için Rüzgar Ajans’ın firma hesabınızı onaylaması gerekiyor.
            </p>
            <button type="button" className="btn-neon mt-6 w-full" onClick={() => setOpen(false)}>
              Tamam
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function CardBody({ card, index, locked, shiftBadge, inCart }: { card: CatalogCard; index: number; locked: boolean; shiftBadge?: boolean; inCart?: boolean }) {
  return (
    <>
      <div className="relative">
        <img
          src={card.photoUrl}
          alt={card.firstName}
          width={480}
          height={640}
          loading={index < 4 ? "eager" : "lazy"}
          fetchPriority={index < 4 ? "high" : "auto"}
          decoding="async"
          className="aspect-[3/4] w-full bg-neon-soft object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <span className={`absolute top-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[11px] font-semibold backdrop-blur ${shiftBadge ? "left-14" : "left-3"}`}>
          #{String(index + 1).padStart(2, "0")}
        </span>
        {card.sales > 0 && (
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-neon px-2.5 py-1 text-[11px] font-semibold text-white">
            <Flame className="size-3" /> {card.sales} lisans
          </span>
        )}
        <span className="absolute right-3 bottom-3 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] text-white backdrop-blur">
          {card.photoCount} fotoğraf
        </span>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display font-bold">
              {card.firstName}{" "}
              {locked ? (
                <span className="inline-block blur-[5px] select-none" aria-hidden>Soyad</span>
              ) : (
                card.surname
              )}
            </div>
            {card.owned && <div className="text-[11px] font-semibold text-neon">Bu lisansı satın aldınız</div>}
            {inCart && <div className="text-[11px] font-semibold text-neon">Sepette</div>}
            {(locked || card.meta) && (
              <div className={`text-xs text-black/50 ${locked ? "blur-[5px] select-none" : ""}`} aria-hidden={locked}>
                {locked ? "yaş · şehir" : card.meta}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-[10px] text-black/40 uppercase">seçerek · {licenseSpan(FIGURAN_MONTHS)}</div>
            <div className="font-display font-bold text-neon">{formatTL(FIGURAN_PICKED_PRICE)}</div>
          </div>
        </div>
        <div className={`flex flex-wrap gap-1 ${locked ? "blur-[5px] select-none" : ""}`} aria-hidden={locked}>
          {locked ? (
            <>
              <span className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> Yasak</span>
              <span className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> Yasak</span>
            </>
          ) : (
            <>
              {card.restrictions?.slice(0, 3).map((r) => (
                <span key={r} className="chip-ban px-2 py-0.5 text-[10px]"><Ban className="size-2.5" /> {restrictionLabel(r)}</span>
              ))}
              {(card.restrictions?.length ?? 0) > 3 && <span className="chip px-2 py-0.5 text-[10px]">+{card.restrictions!.length - 3} yasak</span>}
              {card.restrictions?.length === 0 && <span className="chip border-green-200 bg-green-50 px-2 py-0.5 text-[10px] text-green-700">Yasak yok</span>}
            </>
          )}
        </div>
      </div>
    </>
  );
}
