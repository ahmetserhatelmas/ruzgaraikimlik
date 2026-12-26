"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { insertFiguranPurchases } from "@/lib/figuran-purchase";
import { DURATIONS, FIGURAN_MONTHS, FIGURAN_PICKED_PRICE, MEDIA_MONTHS, MEDIA_PRICE, TALENT_SHARE, licenseSpan } from "@/lib/pricing";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function createMediaLicense(companyId: string, photoId: string, project: string): Promise<{ id: string } | { error: string }> {
  if (!project) return { error: "Proje adı zorunludur." };
  const admin = createAdminClient();
  const { data: company } = await admin
    .from("companies")
    .select("id, approved, company_name, tax_number, tax_office, address")
    .eq("id", companyId)
    .single();
  if (!company?.approved) return { error: "Hesabınızın onaylı olması lazım." };
  if (!company.company_name || !company.tax_number) {
    return { error: "Satın almadan önce firma unvanı ve vergi numaranızı profilinize ekleyin." };
  }

  const { data: photo } = await admin
    .from("talent_photos")
    .select("id, talent_id, storage_path")
    .eq("id", photoId)
    .eq("is_active", true)
    .maybeSingle();
  if (!photo) return { error: "Fotoğraf bulunamadı." };

  const { data: talent } = await admin
    .from("talents")
    .select("id, display_name, restrictions, restrictions_note")
    .eq("id", photo.talent_id)
    .eq("status", "active")
    .eq("is_test", false)
    .maybeSingle();
  if (!talent) return { error: "Bu oyuncu şu anda lisanslamaya açık değil." };

  const { data: videos } = await admin.from("talent_videos").select("kind").eq("talent_id", talent.id);
  const kinds = new Set((videos ?? []).map((video) => video.kind));
  if (!kinds.has("video") || !kinds.has("voice")) {
    return { error: "Bu oyuncunun videosu ve ses dosyası henüz yok." };
  }

  const total = MEDIA_PRICE;
  const talentShare = Math.round(total * TALENT_SHARE * 100) / 100;
  const starts = new Date();
  const ends = new Date(starts);
  ends.setMonth(ends.getMonth() + MEDIA_MONTHS);
  const row = {
    contract_no: `RZG-${starts.toISOString().slice(0, 10).replaceAll("-", "")}-${Math.random().toString(16).slice(2, 8).toUpperCase()}`,
    company_id: company.id,
    talent_id: talent.id,
    photo_id: photo.id,
    photo_path: photo.storage_path,
    usage_type: "oyuncu" as const,
    duration_months: MEDIA_MONTHS,
    project_name: project,
    starts_at: starts.toISOString(),
    ends_at: ends.toISOString(),
    unit_price: total,
    total_price: total,
    talent_share: talentShare,
    agency_share: Math.round((total - talentShare) * 100) / 100,
    restrictions: talent.restrictions ?? [],
    restrictions_note: talent.restrictions_note,
    talent_name: talent.display_name,
    company_name: company.company_name,
    company_tax_number: company.tax_number,
    company_tax_office: company.tax_office,
    company_address: company.address,
    includes_media: true,
  };

  let inserted = await admin.from("purchases").insert(row).select("id").single();
  if (inserted.error?.message.includes("includes_media")) {
    const { includes_media: _ignored, ...withoutFlag } = row;
    inserted = await admin.from("purchases").insert(withoutFlag).select("id").single();
  }
  if (inserted.error || !inserted.data) return { error: inserted.error?.message || "Satın alma kaydı açılamadı." };
  return { id: inserted.data.id };
}

export async function purchasePhoto(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return { error: "Hesabınızın onaylı olması lazım." };
  }

  const rawUsage = str(form, "usage");
  const withMedia = rawUsage === "medya";
  const usage = withMedia ? "oyuncu" : rawUsage;
  const months = withMedia ? MEDIA_MONTHS : usage === "figuran" ? FIGURAN_MONTHS : Number(str(form, "months"));
  if (withMedia) {
    if (months !== MEDIA_MONTHS) return { error: `Video ve ses lisansı ${licenseSpan(MEDIA_MONTHS)}dır.` };
  } else if (usage === "figuran") {
    if (months !== FIGURAN_MONTHS) return { error: `AI figüran lisansı ${licenseSpan(FIGURAN_MONTHS)}dır.` };
  } else if (usage !== "oyuncu" || !DURATIONS.some((d) => d.months === months)) {
    return { error: "Lisans süresi ve kullanım türünü seçin." };
  }
  if (!form.get("accept")) return { error: "Oyuncunun yasaklarını ve sözleşme şartlarını kabul etmelisiniz." };

  if (withMedia) {
    const created = await createMediaLicense(user.id, str(form, "photo_id"), str(form, "project"));
    if ("error" in created) return created;
    revalidatePath("/firma/satin-alimlar");
    redirect(`/sozlesme/${created.id}?yeni=1`);
  }

  if (usage === "figuran") {
    const created = await insertFiguranPurchases({
      companyId: user.id,
      project: str(form, "project"),
      batchId: null,
      items: [{ photoId: str(form, "photo_id"), unit: FIGURAN_PICKED_PRICE }],
    });
    if ("error" in created) return created;
    if (created.talentIds.length) {
      await createAdminClient().from("cart_lines").delete().eq("company_id", user.id).eq("kind", "picked").in("talent_id", created.talentIds);
    }
    revalidatePath("/firma", "layout");
    revalidatePath("/firma/sepet");
    revalidatePath("/firma/satin-alimlar");
    revalidatePath("/oyuncu/satislar");
    redirect(`/sozlesme/${created.ids[0]}?yeni=1`);
  }

  const { data, error } = await supabase.rpc("purchase_photo", {
    p_photo_id: str(form, "photo_id"),
    p_usage: usage,
    p_months: months,
    p_project: str(form, "project"),
  });
  if (error) return { error: error.message };

  revalidatePath("/firma/satin-alimlar");
  redirect(`/sozlesme/${data}?yeni=1`);
}

export async function updateCompany(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user } = await requireRole("company");
  const { error } = await supabase
    .from("companies")
    .update({
      company_name: str(form, "company_name"),
      authorized_person: str(form, "authorized_person") || null,
      tax_office: str(form, "tax_office") || null,
      tax_number: str(form, "tax_number") || null,
      address: str(form, "address") || null,
      website: str(form, "website") || null,
    })
    .eq("id", user.id);
  if (error) return { error: "Kaydedilemedi: " + error.message };

  revalidatePath("/firma", "layout");
  return { message: "Firma bilgileri güncellendi." };
}
