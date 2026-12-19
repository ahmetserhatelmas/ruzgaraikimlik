import Link from "next/link";
import { ConfirmForm } from "@/components/confirm-form";
import { PageHeader } from "@/components/dashboard-shell";
import {
  addAppointmentSlot,
  createTalentAccount,
  createTalentDirect,
  fillAppointmentDays,
} from "@/app/admin/actions";
import { requireRole } from "@/lib/auth";
import { slotDayKey, slotDayLabel, slotTimeLabel } from "@/lib/format";
import { AccountForm, CancelForm, DirectAccountForm, SlotForm, WeekdayForm } from "./forms";
import { OpenSlots } from "./open-slots";

export const instant = false;

type Slot = { id: string; starts_at: string; ends_at: string };
type Application = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  status: "booked" | "account_created" | "cancelled";
  user_id: string | null;
  slot_id: string;
  appointment_slots: Slot | Slot[] | null;
};

const STATUS: Record<Application["status"], string> = {
  booked: "Randevu alındı",
  account_created: "Hesap açıldı",
  cancelled: "İptal",
};

function slotOf(app: Application) {
  return Array.isArray(app.appointment_slots) ? app.appointment_slots[0] : app.appointment_slots;
}

export default async function AppointmentsPage() {
  const { supabase } = await requireRole("admin");
  const [{ data: applications, error: appError }, { data: slots, error: slotError }, { data: weekdays }] = await Promise.all([
    supabase
      .from("applications")
      .select("id, full_name, phone, email, status, user_id, slot_id, appointment_slots(id, starts_at, ends_at)")
      .order("created_at", { ascending: false })
      .returns<Application[]>(),
    supabase.from("appointment_slots").select("id, starts_at, ends_at").order("starts_at").returns<Slot[]>(),
    supabase.from("studio_weekdays").select("weekday, is_open").returns<{ weekday: number; is_open: boolean }[]>(),
  ]);
  const openWeekdays = weekdays?.length
    ? weekdays.filter((day) => day.is_open).map((day) => day.weekday)
    : [1, 2, 3, 4, 5];

  const taken = new Set((applications ?? []).filter((a) => a.status !== "cancelled").map((a) => a.slot_id));
  const bookedByDay: Record<string, number> = {};
  for (const app of applications ?? []) {
    if (app.status === "cancelled") continue;
    const when = slotOf(app)?.starts_at;
    if (!when) continue;
    const key = slotDayKey(when);
    bookedByDay[key] = (bookedByDay[key] ?? 0) + 1;
  }
  const open = (slots ?? []).filter((s) => new Date(s.starts_at) > new Date() && !taken.has(s.id));
  const rows = [...(applications ?? [])].sort((a, b) => {
    const as = slotOf(a)?.starts_at ?? "";
    const bs = slotOf(b)?.starts_at ?? "";
    return as < bs ? 1 : -1;
  });
  const missing = appError || slotError;

  return (
    <>
      <PageHeader title="Randevular" desc="Boş çekim saatlerini aç, başvuruları yönet ve oyuncuya hesap oluştur." />
      {missing && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Randevu tabloları yok. Supabase SQL editöründe <span className="font-semibold">0004_appointments.sql</span> dosyasını çalıştırın.
        </div>
      )}

      <div className="mb-8">
        <DirectAccountForm action={createTalentDirect} />
      </div>

      <div className="mb-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <SlotForm action={addAppointmentSlot} />
        <div className="grid content-start gap-4">
          <div className="card">
            <h2 className="font-display text-xl font-bold">Açık günler</h2>
            <p className="mt-2 text-sm text-black/55">Yeni saat yalnızca seçili günlere açılır. Kapattığın güne doldurma saat yazmaz.</p>
            <WeekdayForm open={openWeekdays} />
          </div>
          <div className="card">
            <h2 className="font-display text-xl font-bold">Saatleri ekle</h2>
            <p className="mt-2 text-sm text-black/55">Kendiliğinden ilerlemez. Bastığında bugünden sonraki 24 günü, açık günlere 10:00–16:30 diye doldurur.</p>
            <ConfirmForm
              action={fillAppointmentDays}
              fields={{}}
              message="Açık günlere, bugünden sonraki 24 gün için 10:00–16:30 saatleri eklensin mi? Kapalı günler atlanır. Sildiğin saatler, günü açıksa yeniden açılır."
              label="Saatleri ekle"
              buttonClass="btn-dark mt-5 w-full"
            />
          </div>
        </div>
      </div>

      <h2 className="mb-3 font-display text-xl font-bold">Başvurular</h2>
      <div className="card mb-8 overflow-x-auto p-0">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-b border-black/5 text-left text-xs tracking-wide text-black/40 uppercase">
            <tr>
              <th className="p-4">Saat</th>
              <th className="p-4">Kişi</th>
              <th className="p-4">İletişim</th>
              <th className="p-4">Durum</th>
              <th className="p-4">Hesap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {rows.map((app) => {
              const slot = slotOf(app);
              return (
                <tr key={app.id} className={app.status === "cancelled" ? "opacity-50" : ""}>
                  <td className="p-4 font-semibold">
                    {slot ? slotDayLabel(slot.starts_at) : "—"}
                    <div className="text-xs font-normal text-black/45">{slot ? slotTimeLabel(slot.starts_at) : ""}</div>
                  </td>
                  <td className="p-4">{app.full_name}</td>
                  <td className="p-4">
                    {app.email ?? <span className="text-black/45">E-posta yok</span>}
                    <div className="text-xs text-black/45">{app.phone}</div>
                  </td>
                  <td className="p-4">
                    <span className={`chip ${app.status === "account_created" ? "border-green-200 bg-green-50 text-green-700" : app.status === "cancelled" ? "text-black/50" : "border-neon/30 bg-neon-soft text-neon-deep"}`}>
                      {STATUS[app.status]}
                    </span>
                  </td>
                  <td className="p-4">
                    {app.status === "booked" && (
                      <div className="flex flex-col items-start gap-2">
                        <AccountForm action={createTalentAccount} applicationId={app.id} email={app.email} />
                        <CancelForm applicationId={app.id} name={app.full_name} />
                      </div>
                    )}
                    {app.status === "account_created" && app.user_id && (
                      <Link href={`/admin/oyuncu/${app.user_id}`} className="text-xs font-semibold text-neon hover:underline">
                        Fotoğraf ve video ekle
                      </Link>
                    )}
                    {app.status === "account_created" && !app.user_id && <span className="text-xs text-green-700">Oyuncu girişi açık</span>}
                  </td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={5} className="p-8 text-center text-black/50">Henüz başvuru yok.</td></tr>}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 font-display text-xl font-bold">Boş saatler</h2>
      <OpenSlots slots={open.map((slot) => ({ id: slot.id, starts_at: slot.starts_at }))} bookedByDay={bookedByDay} />
    </>
  );
}
