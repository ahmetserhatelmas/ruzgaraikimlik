"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { bookAppointment } from "./actions";
import { FormMessage } from "@/components/form-message";
import { slotDayKey, slotDayLabel, slotTimeLabel } from "@/lib/format";

export type OpenSlot = { id: string; starts_at: string; booked: boolean };

export function BookingForm({ slots }: { slots: OpenSlot[] }) {
  const [state, action, pending] = useActionState(bookAppointment, undefined);
  const days = useMemo(() => {
    const map = new Map<string, OpenSlot[]>();
    for (const slot of slots) {
      const key = slotDayKey(slot.starts_at);
      map.set(key, [...(map.get(key) ?? []), slot]);
    }
    return [...map.entries()];
  }, [slots]);
  const [day, setDay] = useState(days[0]?.[0] ?? "");
  const [slotId, setSlotId] = useState(days[0]?.[1].find((slot) => !slot.booked)?.id ?? "");
  const times = days.find(([key]) => key === day)?.[1] ?? [];

  if (state?.message) {
    return (
      <div className="card mx-auto max-w-lg text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight">Randevun hazır</h1>
        <div className="mt-6"><FormMessage state={state} /></div>
        <Link href="/" className="btn-ghost mt-6">Ana sayfaya dön</Link>
      </div>
    );
  }

  return (
    <form action={action} className="card mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight">Çekim randevusu</h1>
        <p className="mt-2 text-black/55">
          Adını, telefonunu ve e-postanı bırak. Beşiktaş ofisindeki boş bir saati seç. Hesabın çekimden sonra açılır.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="full_name">Ad soyad</label>
          <input id="full_name" name="full_name" required className="input" placeholder="Ad Soyad" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Telefon</label>
          <input id="phone" name="phone" type="tel" required className="input" placeholder="05xx xxx xx xx" />
        </div>
        <div>
          <label className="label" htmlFor="email">E-posta</label>
          <input id="email" name="email" type="email" required className="input" placeholder="ornek@mail.com" />
        </div>
      </div>

      <div>
        <div className="label">Randevu günü</div>
        {days.length === 0 ? (
          <p className="rounded-2xl bg-black/[0.03] px-4 py-6 text-sm text-black/50">Şu an boş saat yok. Biraz sonra tekrar bak.</p>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {days.map(([key, list]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setDay(key);
                    setSlotId(list.find((slot) => !slot.booked)?.id ?? "");
                  }}
                  className={`shrink-0 rounded-2xl border px-4 py-3 text-left text-sm transition ${day === key ? "border-neon bg-neon-soft" : "border-black/10 hover:border-neon/40"}`}
                >
                  <div className="font-semibold">{slotDayLabel(list[0].starts_at)}</div>
                  <div className="text-xs text-black/45">{list.filter((slot) => !slot.booked).length} boş saat</div>
                </button>
              ))}
            </div>
            <div className="label mt-4">Saat</div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {times.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  disabled={slot.booked}
                  onClick={() => setSlotId(slot.id)}
                  className={`rounded-xl border py-2 text-sm font-semibold transition ${
                    slot.booked
                      ? "cursor-not-allowed border-black/5 bg-black/[0.04] text-black/35"
                      : slotId === slot.id
                        ? "border-neon bg-neon py-2.5 text-white"
                        : "border-black/10 py-2.5 hover:border-neon/40"
                  }`}
                >
                  <div className={slot.booked ? "line-through" : ""}>{slotTimeLabel(slot.starts_at)}</div>
                  {slot.booked && <div className="text-[10px] font-bold tracking-wide uppercase">Dolu</div>}
                </button>
              ))}
            </div>
          </>
        )}
        <input type="hidden" name="slot_id" value={slotId} />
      </div>

      <label className="flex items-start gap-3 text-sm text-black/60">
        <input type="checkbox" name="kvkk" className="mt-0.5 size-4 accent-neon" />
        <span>Kişisel bilgilerimin randevu ve çekim organizasyonu için işlenmesini kabul ediyorum.</span>
      </label>

      <FormMessage state={state} />
      <button disabled={pending || !slotId} className="btn-neon w-full py-3.5">
        {pending ? "Kaydediliyor…" : "Randevuyu al"}
      </button>
    </form>
  );
}
