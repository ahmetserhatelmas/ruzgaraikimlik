"use client";

import { useActionState, useState } from "react";
import { addDaySlot, addDayTime, deleteAppointmentDay, deleteAppointmentSlot } from "@/app/admin/actions";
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

function suggestedTime(dayKey: string, labels: string[]) {
  const last = [...labels].sort().at(-1) ?? "09:30";
  const [hour, minute] = last.split(":").map(Number);
  let total = hour * 60 + minute + 30;
  while (total < 24 * 60) {
    const label = `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
    if (new Date(`${dayKey}T${label}:00+03:00`).getTime() > Date.now()) return label;
    total += 30;
  }
  return "10:00";
}

function DayTimeAdd({ dayKey, labels }: { dayKey: string; labels: string[] }) {
  const [state, action, pending] = useActionState(addDayTime, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2 sm:col-span-3 lg:col-span-4">
      <input type="hidden" name="day" value={dayKey} />
      <label className="text-xs font-semibold text-black/45" htmlFor={`time-${dayKey}`}>Bu güne saat</label>
      <input id={`time-${dayKey}`} name="time" type="time" step={1800} required defaultValue={suggestedTime(dayKey, labels)} className="input w-32 py-1.5" />
      <button disabled={pending} className="btn-neon px-4 py-1.5 text-xs">{pending ? "Ekleniyor…" : "Ekle"}</button>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}

export function OpenSlots({ slots, bookedByDay = {} }: { slots: Slot[]; bookedByDay?: Record<string, number> }) {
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
        const bookings = bookedByDay[day.key] ?? 0;
        return (
          <section key={day.key} className="overflow-hidden rounded-2xl border border-black/5 bg-white">
            <div className="flex items-center gap-3 px-4 py-3">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenDay(open ? null : day.key)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
              >
                <span className="font-semibold capitalize">{day.label}</span>
                <span className="text-xs font-medium text-black/45">{day.slots.length} saat {open ? "−" : "+"}</span>
              </button>
              <ConfirmForm
                action={deleteAppointmentDay}
                fields={{ day: day.key }}
                message={
                  bookings
                    ? `${day.label} gününde ${bookings} randevu var. Emin misiniz? Boş saatler silinir, randevulu saatler durur.`
                    : `${day.label} günündeki tüm boş saatler silinsin mi?`
                }
                label="Günü kaldır"
                buttonClass="shrink-0 text-xs font-semibold text-black/40 hover:text-red-600"
              />
            </div>
            {open && (
              <div className="grid gap-2 border-t border-black/5 p-3 sm:grid-cols-3 lg:grid-cols-4">
                <DayTimeAdd dayKey={day.key} labels={labels} />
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
