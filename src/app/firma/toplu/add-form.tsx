"use client";

import { useState } from "react";
import { addBlindLine } from "@/app/firma/cart-actions";
import { formatTL } from "@/lib/format";
import { FIGURAN_PRICE } from "@/lib/pricing";

export function BulkAddForm({ available, counting, children }: { available: number; counting?: boolean; children: React.ReactNode }) {
  const [adet, setAdet] = useState(() => String(Math.min(20, Math.max(available, 1))));
  const parsed = Number.parseInt(adet, 10);
  const asked = adet.trim() !== "" && Number.isFinite(parsed) ? Math.min(500, Math.max(0, parsed)) : null;
  const count = asked == null ? 0 : Math.min(asked, available);
  const ready = asked != null && asked >= 1 && available > 0;

  return (
    <form action={addBlindLine} className="card space-y-4">
      {children}
      <div>
        <label className="label" htmlFor="adet">Kaç kişi</label>
        <input
          id="adet"
          name="adet"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={adet}
          onChange={(event) => setAdet(event.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 3))}
          className="input max-w-xs"
        />
      </div>
      <p className="text-sm leading-relaxed text-black/60">
        Bu kritere uyan <span className="font-semibold text-ink">{counting ? "…" : `${available} kişi`}</span> var.
        {available > 0 && asked != null && asked >= 1 && (
          <>
            {" "}Sepete <span className="font-semibold text-ink">{count} kişi</span> eklenir, tutar{" "}
            <span className="font-semibold text-ink">{formatTL(count * FIGURAN_PRICE)}</span>. Kişi başı {formatTL(FIGURAN_PRICE)}.
            {asked > available && " İstediğiniz sayıdan az kişi uyduğu için bulunan kadar eklenir."}
            {asked <= available && " Satın alma anında bu kişiler uyanlar arasından rastgele seçilir."}
          </>
        )}
        {available > 0 && !ready && " Kaç kişi alınacağını yaz."}
      </p>
      <button disabled={!ready || counting} className="btn-neon">
        Rastgele sepete ekle
      </button>
    </form>
  );
}
