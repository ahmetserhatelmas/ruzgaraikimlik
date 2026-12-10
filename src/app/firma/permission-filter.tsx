"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export function PermissionFilter({
  options,
  selected,
}: {
  options: { code: string; label: string }[];
  selected: string[];
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointer(event: PointerEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  const labels = options.filter((option) => selected.includes(option.code)).map((option) => option.label);
  const title =
    labels.length === 0
      ? "Kullanım izni: hepsi"
      : labels.length === 1
        ? `İzinli: ${labels[0]}`
        : `Kullanım izni: ${labels.length} seçili`;

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((value) => !value)} className="input flex items-center justify-between gap-2 text-left">
        <span className="truncate">{title}</span>
        <ChevronDown className="size-4 shrink-0 text-black/40" />
      </button>
      <div className={`absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-2xl border border-black/10 bg-white p-2 shadow-xl ${open ? "" : "hidden"}`}>
        {options.map((option) => (
          <label key={option.code} className="flex cursor-pointer items-start gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-neon-soft">
            <input
              type="checkbox"
              name="serbest"
              value={option.code}
              defaultChecked={selected.includes(option.code)}
              className="mt-0.5 accent-[#b026ff]"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
