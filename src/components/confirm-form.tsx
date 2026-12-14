"use client";

import { useRef, useState, type ReactNode } from "react";

export function ConfirmForm({
  action,
  fields,
  message,
  label,
  buttonClass,
  ariaLabel,
}: {
  action: (form: FormData) => void | Promise<void>;
  fields: Record<string, string>;
  message: string;
  label: ReactNode;
  buttonClass: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <>
      <button type="button" className={buttonClass} aria-label={ariaLabel} onClick={() => setOpen(true)}>
        {label}
      </button>
      <form ref={formRef} action={action} className="hidden">
        {Object.entries(fields).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      </form>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="card w-full max-w-md p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-2xl font-bold tracking-tight">Emin misiniz?</h2>
            <p className="mt-3 text-sm leading-relaxed text-black/60">{message}</p>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn-ghost flex-1" onClick={() => setOpen(false)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn-neon flex-1"
                onClick={() => {
                  setOpen(false);
                  formRef.current?.requestSubmit();
                }}
              >
                Evet
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
