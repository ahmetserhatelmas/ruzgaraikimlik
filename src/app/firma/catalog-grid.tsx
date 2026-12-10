"use client";

import { useState } from "react";
import Link from "next/link";
import { Ban, Flame } from "lucide-react";
import { formatTL } from "@/lib/format";
import { FIGURAN_PRICE } from "@/lib/pricing";
import { restrictionLabel } from "@/lib/restrictions";

export type CatalogCard = {
  id: string;
  firstName: string;
  surname: string | null;
  meta: string | null;
  restrictions: string[] | null;
  photoUrl: string;
  photoCount: number;
  sales: number;
  owned?: boolean;
};

export function CatalogGrid({ cards, locked }: { cards: CatalogCard[]; locked: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((t, i) => {
          const body = <CardBody card={t} index={i} locked={locked} />;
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
            <Link
              key={t.id}
              href={`/firma/oyuncu/${t.id}`}
              className="group overflow-hidden rounded-3xl border border-black/[0.07] bg-white transition hover:-translate-y-1 hover:border-neon/40 hover:shadow-[0_20px_50px_-20px_rgb(176_38_255/0.45)]"
            >
              {body}
            </Link>
          );
        })}
      </div>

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

function CardBody({ card, index, locked }: { card: CatalogCard; index: number; locked: boolean }) {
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
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[11px] font-semibold backdrop-blur">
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
            {(locked || card.meta) && (
              <div className={`text-xs text-black/50 ${locked ? "blur-[5px] select-none" : ""}`} aria-hidden={locked}>
                {locked ? "yaş · şehir" : card.meta}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="text-[10px] text-black/40 uppercase">figüran · 1 yıl</div>
            <div className="font-display font-bold text-neon">{formatTL(FIGURAN_PRICE)}</div>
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
