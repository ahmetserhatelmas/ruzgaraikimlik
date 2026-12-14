"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { cityOf } from "@/lib/cities";
import { heightOf } from "@/lib/heights";
import { nationalityOf } from "@/lib/nationalities";
import { RESTRICTIONS } from "@/lib/restrictions";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const intOrNull = (f: FormData, k: string) => {
  const n = parseInt(str(f, k), 10);
  return Number.isFinite(n) ? n : null;
};

export async function updateRestrictions(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireRole("talent");
  const valid = new Set<string>(RESTRICTIONS.map((r) => r.code));
  const restrictions = form.getAll("restrictions").map(String).filter((c) => valid.has(c));

  const { error } = await supabase
    .from("talents")
    .update({ restrictions, restrictions_note: str(form, "restrictions_note") || null })
    .eq("id", user.id);
  if (error) return { error: "Kaydedilemedi: " + error.message };

  revalidatePath("/oyuncu", "layout");
  return { message: "Yasak listen güncellendi. Yeni satışlarda bu liste geçerli olacak." };
}

export async function updateTalentProfile(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireRole("talent");
  const fullName = str(form, "full_name");
  const gender = str(form, "gender");
  const postedCity = str(form, "city");
  const postedHeight = str(form, "height_cm");
  const knownCity = cityOf(postedCity);
  let city: string | null = knownCity || null;
  let height = heightOf(postedHeight);
  if ((!city && postedCity) || (height == null && postedHeight)) {
    const { data } = await supabase.from("talents").select("city, height_cm").eq("id", user.id).maybeSingle<{ city: string | null; height_cm: number | null }>();
    if (!city && data?.city === postedCity) city = postedCity;
    const postedNumber = Number.parseInt(postedHeight, 10);
    if (height == null && data?.height_cm === postedNumber && postedNumber >= 50 && postedNumber <= 250) height = postedNumber;
  }

  const [p, t] = await Promise.all([
    supabase
      .from("profiles")
      .update({ full_name: fullName, phone: str(form, "phone") || null, iban: str(form, "iban").replace(/\s/g, "") || null })
      .eq("id", user.id),
    supabase
      .from("talents")
      .update({
        display_name: fullName,
        bio: str(form, "bio") || null,
        city,
        nationality: nationalityOf(str(form, "nationality")) || "Türkiye",
        gender: ["kadin", "erkek", "diger"].includes(gender) ? gender : null,
        birth_year: intOrNull(form, "birth_year"),
        height_cm: height,
      })
      .eq("id", user.id),
  ]);
  if (p.error || t.error) return { error: "Kaydedilemedi: " + (p.error ?? t.error)!.message };

  revalidatePath("/oyuncu", "layout");
  revalidatePath("/firma");
  return { message: "Profilin güncellendi." };
}

export async function changeMyPassword(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireRole("talent");
  const current = str(form, "current_password");
  const next = str(form, "new_password");
  const again = str(form, "new_password_again");
  if (!current) return { error: "Eski şifreni gir." };
  if (next.length < 8) return { error: "Yeni şifre en az 8 karakter olmalı." };
  if (next !== again) return { error: "Yeni şifreler aynı değil." };
  if (next === current) return { error: "Yeni şifre eskisinden farklı olmalı." };
  if (!user.email) return { error: "Hesabın e-postası bulunamadı." };

  const { error: signError } = await supabase.auth.signInWithPassword({ email: user.email, password: current });
  if (signError) return { error: "Eski şifre yanlış." };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: "Şifre güncellenemedi." };
  return { message: "Şifren güncellendi." };
}

export async function deleteMyAccount(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireRole("talent");
  if (str(form, "confirm").toLocaleUpperCase("tr-TR") !== "SİL") {
    return { error: "Onaylamak için kutuya SİL yazın." };
  }

  const admin = createAdminClient();

  // Satılmış fotoğraflar lisans süresi boyunca firmanın erişimi için saklanır.
  const [{ data: photos }, { data: sold }] = await Promise.all([
    admin.from("talent_photos").select("storage_path").eq("talent_id", user.id),
    admin.from("purchases").select("photo_path").eq("talent_id", user.id),
  ]);
  const soldPaths = new Set((sold ?? []).map((s) => s.photo_path));
  const removable = (photos ?? []).map((p) => p.storage_path).filter((p) => !soldPaths.has(p));
  if (removable.length) await admin.storage.from("talent-photos").remove(removable);

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "Hesap silinemedi: " + error.message };

  await supabase.auth.signOut();
  redirect("/?hesap=silindi");
}
