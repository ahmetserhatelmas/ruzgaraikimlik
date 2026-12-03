"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { DURATIONS, FIGURAN_MONTHS, FIGURAN_PRICE } from "@/lib/pricing";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function purchasePhoto(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return { error: "Hesabınızın onaylı olması lazım." };
  }

  const usage = str(form, "usage");
  const months = usage === "figuran" ? FIGURAN_MONTHS : Number(str(form, "months"));
  if (usage === "figuran") {
    if (months !== FIGURAN_MONTHS) return { error: "AI figüran lisansı 1 yıllıktır." };
  } else if (usage !== "oyuncu" || !DURATIONS.some((d) => d.months === months)) {
    return { error: "Lisans süresi ve kullanım türünü seçin." };
  }
  if (!form.get("accept")) return { error: "Oyuncunun yasaklarını ve sözleşme şartlarını kabul etmelisiniz." };

  const { data, error } = await supabase.rpc("purchase_photo", {
    p_photo_id: str(form, "photo_id"),
    p_usage: usage,
    p_months: months,
    p_project: str(form, "project"),
  });
  if (error) return { error: error.message };

  if (usage === "figuran") {
    const purchaseId = String(data);
    const { data: row } = await supabase
      .from("purchases")
      .select("total_price, duration_months")
      .eq("id", purchaseId)
      .single();
    const priced =
      row &&
      Number(row.duration_months) === FIGURAN_MONTHS &&
      Math.round(Number(row.total_price)) === FIGURAN_PRICE;
    if (!priced) {
      await createAdminClient().from("purchases").delete().eq("id", purchaseId);
      return { error: "Figüran lisansı 2.000 TL ve 1 yıl olmalı. İşlem kayda geçmedi." };
    }
  }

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
