"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export function PermissionFilter({
  options,
  selected,
  submitOnReset = true,
}: {
  options: { code: string; label: string }[];
  selected: string[];
  submitOnReset?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(selected);
  const box = useRef<HTMLDivElement>(null);
  const resetAfter = useRef(false);
  const selectedKey = selected.join(",");

  useEffect(() => {
    setChecked(selectedKey ? selectedKey.split(",") : []);
  }, [selectedKey]);

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  useEffect(() => {
    if (!resetAfter.current) return;
    resetAfter.current = false;
    const form = box.current?.closest("form");
    if (submitOnReset) form?.requestSubmit();
    else form?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [checked, submitOnReset]);

  function toggle(code: string, on: boolean) {
    setChecked((current) => (on ? [...current.filter((item) => item !== code), code] : current.filter((item) => item !== code)));
  }

  function reset() {
    resetAfter.current = true;
    setChecked([]);
    setOpen(false);
  }

  const labels = options.filter((option) => checked.includes(option.code)).map((option) => option.label);

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} className="input flex min-h-11 items-center justify-between gap-2 text-left">
        <span className="line-clamp-2">
          {labels.length ? labels.join(", ") : "Kullanım izni: hepsi"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-black/40" />
      </button>
      <div className={`absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-2xl border border-black/10 bg-white p-2 shadow-xl ${open ? "" : "hidden"}`}>
        {options.map((option) => (
          <label key={option.code} className="flex cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-neon-soft">
            <input
              type="checkbox"
              name="serbest"
              value={option.code}
              checked={checked.includes(option.code)}
              onChange={(event) => toggle(option.code, event.target.checked)}
              className="mt-0.5 accent-[#b026ff]"
            />
            <span>{option.label}</span>
          </label>
        ))}
        <button type="button" onClick={reset} disabled={checked.length === 0} className="mt-1 w-full rounded-xl px-2 py-2 text-left text-sm font-semibold text-neon hover:bg-neon-soft disabled:text-black/30">
          Hepsine dön
        </button>
      </div>
    </div>
  );
}
