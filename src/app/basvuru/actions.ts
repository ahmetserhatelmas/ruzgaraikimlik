"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { slotDayLabel, slotTimeLabel } from "@/lib/format";
import { sendAppointmentEmail } from "@/lib/mail";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function bookAppointment(_: FormState, form: FormData): Promise<FormState> {
  if (!form.get("kvkk")) return { error: "Devam etmek için aydınlatma metnini onaylamalısın." };
  const slot = str(form, "slot_id");
  if (!slot) return { error: "Bir randevu saati seç." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("book_appointment", {
    p_slot: slot,
    p_name: str(form, "full_name"),
    p_phone: str(form, "phone"),
    p_email: str(form, "email"),
  });
  if (error) {
    const message = error.message.replace(/^.*ERROR:\s*/, "").split("\n")[0];
    return { error: message || "Randevu alınamadı." };
  }

  const startsAt = data ? String(data) : "";
  const when = startsAt ? `${slotDayLabel(startsAt)} · ${slotTimeLabel(startsAt)}` : "seçtiğin saat";
  const emailed = startsAt && str(form, "email")
    ? await sendAppointmentEmail({ to: str(form, "email"), name: str(form, "full_name"), startsAt })
    : { ok: false };
  revalidatePath("/basvuru");
  revalidatePath("/basvuru/randevu");
  const posta = emailed.ok ? "&posta=1" : "";
  redirect(`/basvuru/randevu?alindi=${encodeURIComponent(when)}${posta}`);
}
