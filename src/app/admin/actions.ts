"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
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
