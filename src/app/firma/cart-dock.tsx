"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { clearCart } from "./cart-actions";

export function CartDock({
  people,
  total,
  lines,
}: {
  people: number;
  total: string;
  lines: { id: string; label: string; price: string }[];
}) {
  const path = usePathname();
  const [ask, setAsk] = useState(false);
  const [pending, startTransition] = useTransition();
  if (!lines.length || path.startsWith("/firma/sepet")) return null;
  const shown = lines.slice(0, 4);
  const extra = lines.length - shown.length;

  function confirm() {
    startTransition(async () => {
      await clearCart();
      setAsk(false);
    });
  }

  return (
    <>
      <div className="fixed right-4 bottom-4 z-30 w-[min(280px,calc(100%-2rem))] rounded-3xl border border-black/[0.07] bg-white p-4 shadow-[0_18px_50px_-24px_rgb(176_38_255/0.7)]">
        <Link href="/firma/sepet" className="block">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-display font-bold">
              <ShoppingBag className="size-4 text-neon" />
              Sepet
            </span>
            <span className="text-sm font-semibold text-neon">{people} kişi</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {shown.map((line) => (
              <li key={line.id} className="flex items-baseline justify-between gap-3">
                <span className="truncate text-black/70">{line.label}</span>
                <span className="shrink-0 font-semibold">{line.price}</span>
              </li>
            ))}
            {extra > 0 && <li className="text-xs text-black/45">+{extra} satır daha</li>}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">
            <span className="text-xs font-semibold tracking-wide text-black/40 uppercase">Toplam</span>
            <span className="font-display font-bold text-neon">{total}</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setAsk(true)}
          className="mt-3 w-full rounded-full border border-black/10 py-2 text-xs font-semibold text-black/55 hover:border-red-200 hover:text-red-600"
        >
          Sepeti boşalt
        </button>
      </div>

      {ask && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => !pending && setAsk(false)}>
          <div
            role="dialog"
            aria-labelledby="sepet-bosalt"
            className="card w-full max-w-md p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="sepet-bosalt" className="font-display text-2xl font-bold tracking-tight">
              Sepeti boşaltmak istiyor musunuz?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-black/60">
              Emin misiniz? Sepetteki herkes çıkar.
            </p>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn-ghost flex-1" disabled={pending} onClick={() => setAsk(false)}>
                Vazgeç
              </button>
              <button type="button" className="btn-danger flex-1" disabled={pending} onClick={confirm}>
                {pending ? "Boşaltılıyor…" : "Evet, boşalt"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
