import type { SupabaseClient } from "@supabase/supabase-js";

export async function realPurchasesOnly<T extends { talent_id: string | null; company_id: string | null }>(
  supabase: SupabaseClient,
  purchases: T[],
) {
  const [{ data: talents }, { data: companies }] = await Promise.all([
    supabase.from("talents").select("id").eq("is_test", true),
    supabase.from("companies").select("id").eq("is_test", true),
  ]);
  const testTalents = new Set((talents ?? []).map((row) => row.id));
  const testCompanies = new Set((companies ?? []).map((row) => row.id));
  return purchases.filter((purchase) => {
    if (purchase.talent_id && testTalents.has(purchase.talent_id)) return false;
    if (purchase.company_id && testCompanies.has(purchase.company_id)) return false;
    return true;
  });
}
