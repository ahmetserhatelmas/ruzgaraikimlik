"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { DURATIONS } from "@/lib/pricing";
import type { FormState } from "@/app/(auth)/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function purchasePhoto(_: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireRole("company");

  const months = Number(str(form, "months"));
  const usage = str(form, "usage");
  if (!DURATIONS.some((d) => d.months === months) || !["figuran", "oyuncu"].includes(usage)) {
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
