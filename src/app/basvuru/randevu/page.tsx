import Link from "next/link";
import { io } from "next/cache";
import { Logo } from "@/components/logo";
import { FormMessage } from "@/components/form-message";
import { createAdminClient } from "@/lib/supabase/admin";
import { BookingForm, type OpenSlot } from "../booking-form";

export const instant = false;

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ alindi?: string | string[]; posta?: string | string[] }>;
}) {
  const sp = await searchParams;
  const bookedAt = typeof sp.alindi === "string" ? sp.alindi : "";
  const mailed = sp.posta === "1";
  // Saat okuması derleme sırasında değil, istek anında yapılsın.
  await io();
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const [{ data: slotRows, error }, { data: taken }] = await Promise.all([
    admin.from("appointment_slots").select("id, starts_at").gt("starts_at", now).order("starts_at"),
    admin.from("applications").select("slot_id").neq("status", "cancelled"),
  ]);
  const booked = new Set((taken ?? []).map((row) => row.slot_id));
  const slots: OpenSlot[] = (slotRows ?? []).map((slot) => ({
    id: slot.id,
    starts_at: slot.starts_at,
    booked: booked.has(slot.id),
  }));

  return (
    <div className="min-h-screen bg-[#faf9fc]">
      <header className="border-b border-black/5 bg-white/80 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <Logo />
          <Link href="/basvuru" className="btn-ghost">Süreci gör</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        {error ? (
          <div className="card text-sm text-amber-900">
            Randevu takvimi henüz hazır değil. Supabase SQL editöründe 0004_appointments.sql dosyasını çalıştırın.
          </div>
        ) : bookedAt ? (
          <div className="card mx-auto max-w-lg text-center">
            <h1 className="font-display text-3xl font-bold tracking-tight">Randevun hazır</h1>
            <div className="mt-6">
              <FormMessage state={{ message: `Randevun alındı: ${bookedAt}. Beşiktaş ofisinde görüşürüz. Lütfen kimlik veya pasaportunuzu yanınızda getirin. Hesabın çekimden sonra ekibimiz tarafından açılacak.${mailed ? " Aynı bilgiler e-posta adresine de gönderildi." : ""}` }} />
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/basvuru/randevu" className="btn-neon">Başka randevu al</Link>
              <Link href="/" className="btn-ghost">Ana sayfaya dön</Link>
            </div>
          </div>
        ) : (
          <BookingForm slots={slots} />
        )}
      </main>
    </div>
  );
}
