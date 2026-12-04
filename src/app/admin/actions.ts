"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function requireAdmin() {
  const session = await requireRole("admin");
  if (session.profile.role !== "admin") throw new Error("Yetkisiz");
  return session;
}

export async function saveTalentContract(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const id = str(form, "talent_id");
  const status = str(form, "status");
  if (!["pending", "active", "passive"].includes(status)) return { error: "Geçersiz durum." };

  const signedAt = str(form, "contract_signed_at");
  if (status === "active" && !signedAt) {
    return { error: "Aktifleştirmek için ıslak imza tarihini girin." };
  }

  const { error } = await supabase
    .from("talents")
    .update({
      status,
      contract_signed_at: signedAt ? new Date(signedAt).toISOString() : null,
      contract_ref: str(form, "contract_ref") || null,
      appearance_tags: str(form, "appearance_tags").split(",").map((t) => t.trim()).filter(Boolean),
    })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath(`/admin/oyuncu/${id}`);
  revalidatePath("/admin");
  return { message: "Kaydedildi." };
}

const SLOT_MINUTES = 30;

function istanbulSlot(day: string, hour: number, minute = 0) {
  return new Date(`${day}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`);
}

function halfHourStarts() {
  const out: { hour: number; minute: number }[] = [];
  for (let m = 10 * 60; m < 17 * 60; m += SLOT_MINUTES) out.push({ hour: Math.floor(m / 60), minute: m % 60 });
  return out;
}

export async function addAppointmentSlot(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const raw = str(form, "starts_at");
  if (!raw) return { error: "Tarih ve saat seçin." };
  const starts = new Date(`${raw}:00+03:00`);
  if (Number.isNaN(starts.getTime()) || starts.getTime() < Date.now()) {
    return { error: "Gelecek bir saat seçin." };
  }
  const { error } = await supabase.from("appointment_slots").insert({
    starts_at: starts.toISOString(),
    ends_at: new Date(starts.getTime() + SLOT_MINUTES * 60 * 1000).toISOString(),
  });
  if (error) return { error: error.message.includes("duplicate") ? "Bu saat zaten var." : error.message };
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
  return { message: "Saat eklendi." };
}

export async function fillAppointmentDays() {
  const { supabase } = await requireAdmin();
  const rows: { starts_at: string; ends_at: string }[] = [];
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" });
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Istanbul", weekday: "short" });
  const seen = new Set<string>();
  for (let i = 1; i <= 24; i++) {
    const key = dayKey.format(new Date(Date.now() + i * 864e5));
    if (seen.has(key)) continue;
    seen.add(key);
    if (weekday.format(new Date(`${key}T12:00:00+03:00`)) === "Sat" || weekday.format(new Date(`${key}T12:00:00+03:00`)) === "Sun") continue;
    for (const { hour, minute } of halfHourStarts()) {
      const starts = istanbulSlot(key, hour, minute);
      if (starts.getTime() <= Date.now()) continue;
      rows.push({ starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + SLOT_MINUTES * 60 * 1000).toISOString() });
    }
  }
  if (!rows.length) return;
  const { error } = await supabase.from("appointment_slots").upsert(rows, { onConflict: "starts_at", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
}

export async function deleteAppointmentSlot(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "slot_id");
  const { count } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("slot_id", id);
  if (count) throw new Error("Bu saatte başvuru var.");
  const { error } = await supabase.from("appointment_slots").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
}

export async function cancelApplication(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("applications").update({ status: "cancelled" }).eq("id", str(form, "application_id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
}

export async function createTalentAccount(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const applicationId = str(form, "application_id");
  const password = str(form, "password");
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı." };

  const { data: application } = await supabase
    .from("applications")
    .select("id, full_name, phone, email, status, user_id")
    .eq("id", applicationId)
    .maybeSingle<{ id: string; full_name: string; phone: string; email: string; status: string; user_id: string | null }>();
  if (!application) return { error: "Başvuru bulunamadı." };
  if (application.status === "cancelled") return { error: "İptal edilmiş başvuruya hesap açılmaz." };
  if (application.user_id) return { error: "Bu başvuru için hesap zaten açılmış." };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: application.email,
    password,
    email_confirm: true,
    user_metadata: {
      role: "talent",
      full_name: application.full_name,
      phone: application.phone,
      city: "İstanbul",
    },
  });
  if (error || !data.user) {
    return { error: error?.message.includes("registered") ? "Bu e-posta ile zaten bir hesap var." : error?.message ?? "Hesap açılamadı." };
  }

  const { error: linkError } = await supabase
    .from("applications")
    .update({ user_id: data.user.id, status: "account_created" })
    .eq("id", application.id);
  if (linkError) return { error: linkError.message };

  revalidatePath("/admin/randevular");
  revalidatePath("/admin");
  return { message: `Hesap açıldı. Oyuncu girişi: ${application.email}` };
}

export async function setCompanyApproval(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "company_id");
  const approved = str(form, "approved") === "true";
  const { error } = await supabase.from("companies").update({ approved }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/firmalar");
  revalidatePath("/firma");
}

export async function addPhoto(input: { talentId: string; path: string; price: number; title: string }) {
  const { supabase } = await requireAdmin();
  if (!(input.price > 0)) return { error: "Fiyat 0'dan büyük olmalı." };

  const { count } = await supabase
    .from("talent_photos")
    .select("id", { count: "exact", head: true })
    .eq("talent_id", input.talentId);

  const { error } = await supabase.from("talent_photos").insert({
    talent_id: input.talentId,
    storage_path: input.path,
    price: input.price,
    title: input.title || null,
    sort_order: count ?? 0,
  });
  if (error) {
    await supabase.storage.from("talent-photos").remove([input.path]);
    return { error: error.message };
  }
  revalidatePath(`/admin/oyuncu/${input.talentId}`);
  return {};
}

export async function updatePhoto(form: FormData) {
  const { supabase } = await requireAdmin();
  const price = Number(str(form, "price"));
  const { error } = await supabase
    .from("talent_photos")
    .update({ price: price > 0 ? price : undefined, is_active: form.get("is_active") === "on" })
    .eq("id", str(form, "photo_id"));
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/oyuncu/${str(form, "talent_id")}`);
}

export async function deletePhoto(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "photo_id");
  const { data: photo } = await supabase.from("talent_photos").select("storage_path, talent_id").eq("id", id).single();
  if (!photo) return;

  const { count } = await supabase
    .from("purchases")
    .select("id", { count: "exact", head: true })
    .eq("photo_path", photo.storage_path);

  await supabase.from("talent_photos").delete().eq("id", id);
  // Satılmış görüntü, sözleşmede gösterilmeye devam etmesi için storage'da kalır.
  if (!count) await supabase.storage.from("talent-photos").remove([photo.storage_path]);

  revalidatePath(`/admin/oyuncu/${photo.talent_id}`);
}
