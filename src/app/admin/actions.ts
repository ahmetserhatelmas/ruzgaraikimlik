"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { deleteImage, deleteStreamVideo, ensureStreamDownload, imageDeliveryUrl, imageIdFromUrl } from "@/lib/cloudflare";
import { rebuildTalentCollage } from "@/lib/talent-collage";
import { createAdminClient } from "@/lib/supabase/admin";
import { nationalityOf } from "@/lib/nationalities";
import { openingPassword } from "@/lib/opening-password";
import { APPEARANCE_TAGS } from "@/lib/appearance";
import { cityOf } from "@/lib/cities";
import { heightOf } from "@/lib/heights";
import { phoneKey, phoneLoginEmail } from "@/lib/phone";
import { RESTRICTIONS } from "@/lib/restrictions";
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

  const fullName = str(form, "full_name");
  if (fullName.length < 2) return { error: "Ad soyad gerekli." };
  const yearRaw = str(form, "birth_year");
  let birthYear: number | null = null;
  if (yearRaw) {
    const year = Number.parseInt(yearRaw, 10);
    if (!Number.isFinite(year) || year < 1920 || year > new Date().getFullYear()) return { error: "Doğum yılı geçersiz." };
    birthYear = year;
  }

  const signedAt = str(form, "contract_signed_at");
  const allowed = new Set<string>(RESTRICTIONS.map((item) => item.code));
  const restrictions = form.getAll("restrictions").map(String).filter((code) => allowed.has(code));
  const { data: current } = await supabase
    .from("talents")
    .select("appearance_tags, city, height_cm")
    .eq("id", id)
    .maybeSingle<{ appearance_tags: string[]; city: string | null; height_cm: number | null }>();
  const knownTags = new Set<string>([...APPEARANCE_TAGS, ...(current?.appearance_tags ?? [])]);
  const appearanceTags = [...new Set(form.getAll("appearance_tags").map(String).filter((tag) => knownTags.has(tag)))];
  const gender = str(form, "gender");
  const postedCity = str(form, "city");
  const postedHeight = str(form, "height_cm");
  let city: string | null = cityOf(postedCity) || null;
  if (!city && postedCity && current?.city === postedCity) city = postedCity;
  let height = heightOf(postedHeight);
  const postedNumber = Number.parseInt(postedHeight, 10);
  if (height == null && current?.height_cm === postedNumber && postedNumber >= 50 && postedNumber <= 250) height = postedNumber;

  const [{ error }, { error: profileError }] = await Promise.all([
    supabase
      .from("talents")
      .update({
        display_name: fullName,
        bio: str(form, "bio") || null,
        city,
        birth_year: birthYear,
        height_cm: height,
        status,
        contract_signed_at: signedAt ? new Date(signedAt).toISOString() : null,
        contract_ref: str(form, "contract_ref") || null,
        appearance_tags: appearanceTags,
        gender: gender === "kadin" || gender === "erkek" || gender === "diger" ? gender : null,
        nationality: nationalityOf(str(form, "nationality")) || "Türkiye",
        restrictions,
        restrictions_note: str(form, "restrictions_note") || null,
      })
      .eq("id", id),
    supabase
      .from("profiles")
      .update({
        full_name: fullName,
        phone: str(form, "phone") || null,
        iban: str(form, "iban").replace(/\s/g, "") || null,
      })
      .eq("id", id),
  ]);
  if (error || profileError) return { error: (error ?? profileError)!.message };

  revalidatePath(`/admin/oyuncu/${id}`);
  revalidatePath("/admin");
  revalidatePath("/firma");
  revalidatePath(`/firma/oyuncu/${id}`);
  revalidatePath("/oyuncu", "layout");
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
  revalidatePath("/basvuru/randevu");
  return { message: "Saat eklendi." };
}

export async function addDaySlot(form: FormData) {
  await addAppointmentSlot(undefined, form);
}

export async function addDayTime(_: FormState, form: FormData): Promise<FormState> {
  const day = str(form, "day");
  const time = str(form, "time").slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) return { error: "Saat seçin." };
  const next = new FormData();
  next.set("starts_at", `${day}T${time}`);
  return addAppointmentSlot(undefined, next);
}

const WEEKDAY_NUMBER: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export async function saveStudioWeekday(weekday: number, isOpen: boolean) {
  const { supabase } = await requireAdmin();
  if (!Number.isInteger(weekday) || weekday < 1 || weekday > 7) return { error: "Gün seçilemedi." };
  const { error } = await supabase.from("studio_weekdays").upsert({ weekday, is_open: isOpen });
  if (error) return { error: error.message };
  revalidatePath("/admin/randevular");
  return {};
}

export async function fillAppointmentDays() {
  const { supabase } = await requireAdmin();
  const { data: weekdays } = await supabase.from("studio_weekdays").select("weekday, is_open").returns<{ weekday: number; is_open: boolean }[]>();
  const openDays = new Set(
    weekdays?.length ? weekdays.filter((day) => day.is_open).map((day) => day.weekday) : [1, 2, 3, 4, 5],
  );
  const rows: { starts_at: string; ends_at: string }[] = [];
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" });
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Istanbul", weekday: "short" });
  const seen = new Set<string>();
  for (let i = 1; i <= 24; i++) {
    const key = dayKey.format(new Date(Date.now() + i * 864e5));
    if (seen.has(key)) continue;
    seen.add(key);
    const dayNumber = WEEKDAY_NUMBER[weekday.format(new Date(`${key}T12:00:00+03:00`))] ?? 0;
    if (!openDays.has(dayNumber)) continue;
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
  revalidatePath("/basvuru/randevu");
}

export async function deleteAppointmentDay(form: FormData) {
  const { supabase } = await requireAdmin();
  const day = str(form, "day");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Gün seçilemedi.");
  const start = new Date(`${day}T00:00:00+03:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const { data: slots, error } = await supabase
    .from("appointment_slots")
    .select("id")
    .gte("starts_at", start.toISOString())
    .lt("starts_at", end.toISOString());
  if (error) throw new Error(error.message);
  const ids = (slots ?? []).map((slot) => slot.id);
  if (!ids.length) return;

  const { data: apps, error: appError } = await supabase.from("applications").select("slot_id").in("slot_id", ids);
  if (appError) throw new Error(appError.message);
  const blocked = new Set((apps ?? []).map((app) => app.slot_id));
  const free = ids.filter((id) => !blocked.has(id));
  if (!free.length) throw new Error("Bu gündeki saatlerin hepsinde randevu var.");

  const { error: deleteError } = await supabase.from("appointment_slots").delete().in("id", free);
  if (deleteError) throw new Error(deleteError.message);
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
  revalidatePath("/basvuru/randevu");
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
  revalidatePath("/basvuru/randevu");
}

export async function cancelApplication(form: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("applications").update({ status: "cancelled" }).eq("id", str(form, "application_id"));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/randevular");
  revalidatePath("/basvuru");
  revalidatePath("/basvuru/randevu");
}

// Yalnızca telefonla giriş yapan hesaplara bakılır. E-postalı hesapta telefon sadece iletişim bilgisidir.
async function phoneTaken(admin: ReturnType<typeof createAdminClient>, phone: string) {
  const key = phoneKey(phone);
  if (!key) return false;
  const { data } = await admin.from("profiles").select("phone").eq("role", "talent").is("email", null).returns<{ phone: string | null }[]>();
  return (data ?? []).some((row) => phoneKey(row.phone) === key);
}

// E-posta yoksa giriş telefonla yapılır; profilde e-posta boş kalır.
async function openTalentLogin(input: { email: string; password: string; fullName: string; phone: string }) {
  const admin = createAdminClient();
  const byPhone = !input.email;
  if (byPhone && !phoneKey(input.phone)) return { error: "E-posta yoksa geçerli bir telefon girin." };
  if (byPhone && (await phoneTaken(admin, input.phone))) return { error: "Bu telefon ile zaten telefonla giriş yapan bir hesap var." };

  const { data, error } = await admin.auth.admin.createUser({
    email: byPhone ? phoneLoginEmail(input.phone) : input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      role: "talent",
      full_name: input.fullName,
      phone: input.phone,
      city: "İstanbul",
    },
  });
  if (error || !data.user) {
    const taken = error?.message.includes("registered");
    return { error: taken ? (byPhone ? "Bu telefon ile zaten bir hesap var." : "Bu e-posta ile zaten bir hesap var.") : error?.message ?? "Hesap açılamadı." };
  }
  if (byPhone) await admin.from("profiles").update({ email: null }).eq("id", data.user.id);
  const { error: noteError } = await admin.from("talent_passwords").insert({
    talent_id: data.user.id,
    initial_password: input.password,
  });
  if (noteError) return { error: "Hesap açıldı ama şifre notu kaydedilemedi." };

  const { data: fileNo, error: fileError } = await admin.rpc("next_file_number");
  if (fileError || !fileNo) return { error: "Hesap açıldı ama dosya numarası verilemedi." };
  const { error: refError } = await admin.from("talents").update({ contract_ref: fileNo }).eq("id", data.user.id);
  if (refError) return { error: "Hesap açıldı ama dosya numarası yazılamadı." };
  return { userId: data.user.id, fileNo: String(fileNo) };
}

function chosenPassword(fullName: string, phone: string, typed: string) {
  if (typed) {
    if (typed.length < 8) return { error: "Şifre en az 8 karakter olmalı." };
    return { password: typed };
  }
  const password = openingPassword(fullName, phone);
  if (!password) return { error: "Otomatik şifre için ad, soyad ve telefonun son 2 hanesi lazım." };
  return { password };
}

export async function createTalentDirect(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const fullName = str(form, "full_name");
  const phone = str(form, "phone");
  const email = str(form, "email").toLowerCase();
  if (fullName.length < 3) return { error: "Ad soyad girin." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta girin." };
  if (!email && !phoneKey(phone)) return { error: "E-posta ya da telefon girin." };
  const picked = chosenPassword(fullName, phone, str(form, "password"));
  if ("error" in picked) return picked;

  const created = await openTalentLogin({ email, password: picked.password, fullName, phone });
  if ("error" in created) return created;

  revalidatePath("/admin");
  revalidatePath("/admin/randevular");
  return { message: `Hesap açıldı. Dosya no: ${created.fileNo} · Oyuncu girişi: ${email || phone} · Şifre: ${picked.password}` };
}

export async function createTalentAccount(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireAdmin();
  const applicationId = str(form, "application_id");
  const email = str(form, "email").toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Geçerli bir e-posta girin." };

  const { data: application } = await supabase
    .from("applications")
    .select("id, full_name, phone, email, status, user_id")
    .eq("id", applicationId)
    .maybeSingle<{ id: string; full_name: string; phone: string; email: string | null; status: string; user_id: string | null }>();
  if (!application) return { error: "Başvuru bulunamadı." };
  if (application.status === "cancelled") return { error: "İptal edilmiş başvuruya hesap açılmaz." };
  if (application.user_id) return { error: "Bu başvuru için hesap zaten açılmış." };
  if (!email && !phoneKey(application.phone)) return { error: "E-posta ya da geçerli bir telefon gerekli." };

  if (email && email !== (application.email ?? "").toLowerCase()) {
    const { error: emailError } = await supabase.from("applications").update({ email }).eq("id", application.id);
    if (emailError) {
      return { error: emailError.code === "23505" ? "Bu e-posta ile başka bir aktif randevu var." : emailError.message };
    }
  }

  const picked = chosenPassword(application.full_name, application.phone, str(form, "password"));
  if ("error" in picked) return picked;

  const created = await openTalentLogin({
    email,
    password: picked.password,
    fullName: application.full_name,
    phone: application.phone,
  });
  if ("error" in created) return created;

  const { error: linkError } = await supabase
    .from("applications")
    .update({ user_id: created.userId, status: "account_created" })
    .eq("id", application.id);
  if (linkError) return { error: linkError.message };

  revalidatePath("/admin/randevular");
  revalidatePath("/admin");
  return { message: `Hesap açıldı. Dosya no: ${created.fileNo} · Oyuncu girişi: ${email || application.phone} · Şifre: ${picked.password}` };
}

export async function setTalentStatus(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "talent_id");
  const status = str(form, "status");
  if (!["pending", "active", "passive"].includes(status)) throw new Error("Geçersiz durum.");
  const { error } = await supabase.from("talents").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  revalidatePath(`/admin/oyuncu/${id}`);
  revalidatePath("/firma");
  revalidatePath(`/firma/oyuncu/${id}`);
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

const validShot = (shot: number | undefined) => shot === undefined || (Number.isInteger(shot) && shot >= 1 && shot <= 24);

export async function addPhoto(input: { talentId: string; imageId: string; price: number; title: string; shot?: number }) {
  const { supabase } = await requireAdmin();
  if (!(input.price > 0)) return { error: "Fiyat 0'dan büyük olmalı." };
  if (!validShot(input.shot)) return { error: "Çekim seçilemedi." };

  let url: string;
  try {
    url = await imageDeliveryUrl(input.imageId);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Fotoğraf adresi alınamadı." };
  }

  const { count } = await supabase
    .from("talent_photos")
    .select("id", { count: "exact", head: true })
    .eq("talent_id", input.talentId);

  const { data: inserted, error } = await supabase
    .from("talent_photos")
    .insert({
      talent_id: input.talentId,
      storage_path: url,
      price: input.price,
      title: input.title || null,
      sort_order: input.shot ?? count ?? 0,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    await deleteImage(input.imageId).catch(() => undefined);
    return { error: error?.message ?? "Fotoğraf kaydedilemedi." };
  }

  if (input.shot) {
    const { data: old } = await supabase
      .from("talent_photos")
      .select("id, storage_path")
      .eq("talent_id", input.talentId)
      .eq("shot", input.shot)
      .maybeSingle();
    if (old) await removePhotoRow(supabase, old);
    const { error: shotError } = await supabase.from("talent_photos").update({ shot: input.shot }).eq("id", inserted.id);
    if (shotError) return { error: shotError.message.includes("shot") ? "Çekim alanı hazır değil. 0017_shot_slots.sql dosyasını çalıştırın." : shotError.message };
  }
  revalidatePath(`/admin/oyuncu/${input.talentId}`);
  return {};
}

async function removePhotoRow(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], photo: { id: string; storage_path: string }) {
  const { count } = await supabase
    .from("purchases")
    .select("id", { count: "exact", head: true })
    .eq("photo_path", photo.storage_path);

  await supabase.from("talent_photos").delete().eq("id", photo.id);
  // Satılmış görüntü, sözleşmede gösterilmeye devam etmesi için dosyada kalır.
  if (!count) {
    const imageId = imageIdFromUrl(photo.storage_path);
    if (imageId) await deleteImage(imageId).catch(() => undefined);
    else await supabase.storage.from("talent-photos").remove([photo.storage_path]);
  }
}

export async function syncTalentCollage(talentId: string) {
  const { supabase } = await requireAdmin();
  const result = await rebuildTalentCollage(supabase, talentId);
  revalidatePath(`/admin/oyuncu/${talentId}`);
  revalidatePath(`/firma/oyuncu/${talentId}`);
  revalidatePath("/firma");
  revalidatePath("/oyuncu");
  return result;
}

export async function saveTalentVideo(input: { talentId: string; kind: "video" | "voice"; streamUid: string; shot?: number }) {
  const { supabase } = await requireAdmin();
  if (input.kind !== "video" && input.kind !== "voice") return { error: "Geçersiz video türü." };
  if (!validShot(input.shot) || (input.shot && input.kind !== "video")) return { error: "Çekim seçilemedi." };

  const { data: inserted, error } = await supabase
    .from("talent_videos")
    .insert({
      talent_id: input.talentId,
      kind: input.kind,
      stream_uid: input.streamUid,
    })
    .select("id")
    .single();
  if (error || !inserted) {
    const message = error?.message ?? "Video kaydedilemedi.";
    return { error: message.includes("talent_videos_talent_id_kind_key") ? "Video sınırı duruyor. 0012_many_talent_videos.sql dosyasını çalıştırın." : message.includes("talent_videos") ? "Video tablosu yok. Supabase'de 0005_talent_videos.sql dosyasını çalıştırın." : message };
  }

  if (input.shot) {
    const { data: old } = await supabase
      .from("talent_videos")
      .select("id, stream_uid")
      .eq("talent_id", input.talentId)
      .eq("kind", "video")
      .eq("shot", input.shot)
      .maybeSingle();
    if (old) {
      await deleteStreamVideo(old.stream_uid).catch(() => undefined);
      await supabase.from("talent_videos").delete().eq("id", old.id);
    }
    const { error: shotError } = await supabase.from("talent_videos").update({ shot: input.shot }).eq("id", inserted.id);
    if (shotError) return { error: shotError.message.includes("shot") ? "Çekim alanı hazır değil. 0017_shot_slots.sql dosyasını çalıştırın." : shotError.message };
  }

  await ensureStreamDownload(input.streamUid);
  revalidatePath(`/admin/oyuncu/${input.talentId}`);
  revalidatePath(`/firma/oyuncu/${input.talentId}`);
  revalidatePath("/oyuncu");
  return {};
}

export async function deleteTalentVideo(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "video_id");
  const { data: video } = await supabase.from("talent_videos").select("talent_id, stream_uid").eq("id", id).single();
  if (!video) return;
  await deleteStreamVideo(video.stream_uid).catch(() => undefined);
  await supabase.from("talent_videos").delete().eq("id", id);
  revalidatePath(`/admin/oyuncu/${video.talent_id}`);
  revalidatePath(`/firma/oyuncu/${video.talent_id}`);
  revalidatePath("/oyuncu");
}

export async function updatePhoto(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "photo_id");
  const talentId = str(form, "talent_id");
  const active = form.get("is_active") === "on";
  const { data: prev } = await supabase.from("talent_photos").select("is_active, is_collage").eq("id", id).maybeSingle();
  const { error } = await supabase
    .from("talent_photos")
    .update({ price: Number(str(form, "price")) > 0 ? Number(str(form, "price")) : undefined, is_active: active })
    .eq("id", id);
  if (error) throw new Error(error.message);
  if (prev && !prev.is_collage && prev.is_active !== active) await rebuildTalentCollage(supabase, talentId);
  revalidatePath(`/admin/oyuncu/${talentId}`);
  revalidatePath(`/firma/oyuncu/${talentId}`);
}

export async function deleteTalentAccount(form: FormData) {
  await requireAdmin();
  const id = str(form, "talent_id");
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("id, role, email").eq("id", id).maybeSingle<{ id: string; role: string; email: string }>();
  if (!profile || profile.role !== "talent") throw new Error("Oyuncu hesabı bulunamadı.");

  // Satılmış fotoğraf lisans süresi boyunca firmanın erişimi için dosyada kalır.
  const [{ data: photos }, { data: sold }, { data: videos }] = await Promise.all([
    admin.from("talent_photos").select("storage_path").eq("talent_id", id),
    admin.from("purchases").select("photo_path").eq("talent_id", id),
    admin.from("talent_videos").select("stream_uid").eq("talent_id", id),
  ]);
  const soldPaths = new Set((sold ?? []).map((row) => row.photo_path));
  const storagePaths: string[] = [];
  for (const photo of photos ?? []) {
    if (soldPaths.has(photo.storage_path)) continue;
    const imageId = imageIdFromUrl(photo.storage_path);
    if (imageId) await deleteImage(imageId).catch(() => undefined);
    else storagePaths.push(photo.storage_path);
  }
  if (storagePaths.length) await admin.storage.from("talent-photos").remove(storagePaths);
  for (const video of videos ?? []) await deleteStreamVideo(video.stream_uid).catch(() => undefined);

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) throw new Error("Hesap silinemedi: " + error.message);
  if (profile.email) await admin.from("password_resets").delete().eq("email", profile.email);

  revalidatePath("/admin");
  revalidatePath("/admin/randevular");
  revalidatePath("/firma");
  redirect("/admin");
}

export async function deletePhoto(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(form, "photo_id");
  const { data: photo } = await supabase.from("talent_photos").select("id, storage_path, talent_id, is_collage").eq("id", id).single();
  if (!photo) return;

  await removePhotoRow(supabase, photo);

  if (!photo.is_collage) await rebuildTalentCollage(supabase, photo.talent_id);
  revalidatePath(`/admin/oyuncu/${photo.talent_id}`);
  revalidatePath(`/firma/oyuncu/${photo.talent_id}`);
}
