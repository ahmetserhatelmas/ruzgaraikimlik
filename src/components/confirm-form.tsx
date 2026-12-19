"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

function PendingWatcher({ onChange }: { onChange: (pending: boolean) => void }) {
  const { pending } = useFormStatus();
  useEffect(() => onChange(pending), [pending, onChange]);
  return null;
}

export function ConfirmForm({
  action,
  fields,
  message,
  label,
  buttonClass,
  ariaLabel,
  pendingLabel = "İşleniyor…",
}: {
  action: (form: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  message: string;
  label: ReactNode;
  buttonClass: string;
  ariaLabel?: string;
  pendingLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const wasPending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (pending) wasPending.current = true;
    else if (wasPending.current) {
      wasPending.current = false;
      setOpen(false);
    }
  }, [pending]);

  return (
    <>
      <button type="button" className={buttonClass} aria-label={ariaLabel} disabled={pending} onClick={() => setOpen(true)}>
        {pending ? pendingLabel : label}
      </button>
      <form ref={formRef} action={action} className="hidden">
        <PendingWatcher onChange={setPending} />
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </form>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => !pending && setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-busy={pending}
            className="card w-full max-w-md p-7"
            onClick={(e) => e.stopPropagation()}
          >
            {pending ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <Loader2 className="size-8 animate-spin text-neon" />
                <p className="font-display text-xl font-bold">{pendingLabel}</p>
                <p className="text-sm text-black/55">Bu birkaç saniye sürebilir. Sayfayı kapatmayın.</p>
              </div>
            ) : (
              <>
                <h2 className="font-display text-2xl font-bold tracking-tight">Emin misiniz?</h2>
                <p className="mt-3 text-sm leading-relaxed text-black/60">{message}</p>
                <div className="mt-6 flex gap-2">
                  <button type="button" className="btn-ghost flex-1" onClick={() => setOpen(false)}>
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    className="btn-neon flex-1"
                    onClick={() => formRef.current?.requestSubmit()}
                  >
                    Evet
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
