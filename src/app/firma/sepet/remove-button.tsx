"use client";

import { useState } from "react";
import { removeCartLine } from "../cart-actions";

export function RemoveLineButton({
  lineId,
  name,
  label = "Çıkar",
}: {
  lineId: string;
  name: string;
  label?: string;
}) {
  const [ask, setAsk] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setAsk(true)} className="btn-ghost mt-3 px-4 py-1.5 text-xs">
        {label}
      </button>
      {ask && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => setAsk(false)}>
          <div
            role="dialog"
            aria-labelledby="sepet-cikar"
            className="card w-full max-w-md p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="sepet-cikar" className="font-display text-2xl font-bold tracking-tight">
              {name} sepetten çıkarılsın mı?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-black/60">Emin misiniz?</p>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setAsk(false)}>
                Vazgeç
              </button>
              <form action={removeCartLine} className="flex-1">
                <input type="hidden" name="line_id" value={lineId} />
                <button className="btn-danger w-full">Evet, çıkar</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
