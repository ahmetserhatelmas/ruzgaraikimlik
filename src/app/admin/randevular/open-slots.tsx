"use client";

import { useState } from "react";
import { addDaySlot, deleteAppointmentSlot } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { slotDayKey, slotDayLabel } from "@/lib/format";

type Slot = { id: string; starts_at: string };

const HOURS = Array.from({ length: 14 }, (_, i) => {
  const total = 10 * 60 + i * 30;
  return { hour: Math.floor(total / 60), minute: total % 60 };
});

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function istanbulTime(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

export function OpenSlots({ slots }: { slots: Slot[] }) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const groups: { key: string; label: string; slots: Slot[] }[] = [];

  for (const slot of slots) {
    const key = slotDayKey(slot.starts_at);
    const last = groups[groups.length - 1];
    if (last?.key === key) last.slots.push(slot);
    else groups.push({ key, label: slotDayLabel(slot.starts_at), slots: [slot] });
  }

  if (!groups.length) return <p className="text-sm text-black/50">Açık saat yok.</p>;

  return (
    <div className="space-y-2">
      {groups.map((day) => {
        const open = openDay === day.key;
        const byTime = new Map(day.slots.map((slot) => [istanbulTime(slot.starts_at), slot]));
        const fixed = HOURS.map(({ hour, minute }) => `${pad(hour)}:${pad(minute)}`);
        const labels = [...new Set([...fixed, ...byTime.keys()])].sort();
        return (
          <section key={day.key} className="overflow-hidden rounded-2xl border border-black/5 bg-white">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenDay(open ? null : day.key)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <span className="font-semibold capitalize">{day.label}</span>
              <span className="text-xs font-medium text-black/45">{day.slots.length} saat {open ? "−" : "+"}</span>
            </button>
            {open && (
              <div className="grid gap-2 border-t border-black/5 p-3 sm:grid-cols-3 lg:grid-cols-4">
                {labels.map((label) => {
                  const existing = byTime.get(label);
                  const starts = new Date(`${day.key}T${label}:00+03:00`);
                  if (!existing && starts.getTime() <= Date.now()) return null;
                  return (
                    <div key={label} className="flex items-center justify-between rounded-xl bg-[#faf9fc] px-3 py-2">
                      <span className={`text-sm font-semibold ${existing ? "" : "text-black/35"}`}>{label}</span>
                      {existing ? (
                        <ConfirmForm
                          action={deleteAppointmentSlot}
                          fields={{ slot_id: existing.id }}
                          message={`${day.label} ${label} silinsin mi?`}
                          label="Sil"
                          buttonClass="text-xs font-semibold text-black/40 hover:text-red-600"
                        />
                      ) : (
                        <form action={addDaySlot}>
                          <input type="hidden" name="starts_at" value={`${day.key}T${label}`} />
                          <button className="text-xs font-semibold text-neon">Ekle</button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
