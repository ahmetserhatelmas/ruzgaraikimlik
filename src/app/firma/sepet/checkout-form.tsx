"use client";

import { useActionState } from "react";
import { checkoutCart } from "@/app/firma/cart-actions";
import { FormMessage } from "@/components/form-message";
import { formatTL } from "@/lib/format";

export function CheckoutForm({
  scope,
  title,
  total,
  people,
  blindCount,
  disabled,
  note,
  children,
}: {
  scope: "blind" | "picked";
  title: string;
  total: number;
  people: number;
  blindCount: number;
  disabled?: boolean;
  note: string;
  children?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(checkoutCart, undefined);
  const projectId = `project-${scope}`;

  return (
    <form action={action} className="card space-y-4">
      <div className="text-xs font-semibold tracking-wide text-black/40 uppercase">{title}</div>
      {children}
      <input type="hidden" name="scope" value={scope} />
      <input type="hidden" name="blind_count" value={blindCount} />
      <input type="hidden" name="expected_total" value={total} />
      <div>
        <label className="label" htmlFor={projectId}>Proje adı</label>
        <input id={projectId} name="project" className="input" placeholder="Örn. 2027 Bahar Reklam Kampanyası" />
      </div>
      <label className="flex items-start gap-3 text-sm text-black/60">
        <input type="checkbox" name="accept" className="mt-0.5 size-4 accent-neon" />
        <span>Her oyuncunun kendi kullanım yasakları sözleşmesine yazılır. Lisans şartlarını kabul ediyorum.</span>
      </label>
      <FormMessage state={state} />
      <button disabled={pending || disabled || people < 1} className="btn-neon w-full py-3.5 text-base">
        {pending ? "Sözleşmeler oluşturuluyor…" : `${people} kişi · ${formatTL(total)} satın al`}
      </button>
      <p className="text-center text-xs leading-relaxed text-black/40">{note}</p>
    </form>
  );
}
