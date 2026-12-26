import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { FIGURAN_MONTHS, FIGURAN_PICKED_PRICE, FIGURAN_PRICE, TALENT_SHARE } from "@/lib/pricing";

type Item = { photoId: string; unit: number };

function shares(total: number) {
  const talent = Math.round(total * TALENT_SHARE * 100) / 100;
  return { talent, agency: Math.round((total - talent) * 100) / 100 };
}

function contractNo(starts: Date, index: number) {
  const day = starts.toISOString().slice(0, 10).replaceAll("-", "");
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
  return `RZG-${day}-${rand}${index.toString(36).toUpperCase()}`;
}

export async function insertFiguranPurchases(input: {
  companyId: string;
  project: string;
  batchId: string | null;
  items: Item[];
}): Promise<{ ids: string[]; talentIds: string[] } | { error: string }> {
  const project = input.project.trim();
  if (!project) return { error: "Proje adı zorunludur." };
  if (!input.items.length) return { error: "Satın alınacak figüran yok." };
  if (input.items.some((item) => item.unit !== FIGURAN_PRICE && item.unit !== FIGURAN_PICKED_PRICE)) {
    return { error: "Figüran ücreti geçersiz." };
  }

  const admin = createAdminClient();
  const { data: company } = await admin
    .from("companies")
    .select("id, approved, company_name, tax_number, tax_office, address")
    .eq("id", input.companyId)
    .single();
  if (!company?.approved) return { error: "Hesabınızın onaylı olması lazım." };
  if (!company.company_name || !company.tax_number) {
    return { error: "Satın almadan önce firma unvanı ve vergi numaranızı profilinize ekleyin." };
  }

  const photoIds = [...new Set(input.items.map((item) => item.photoId))];
  const { data: photos } = await admin
    .from("talent_photos")
    .select("id, talent_id, storage_path, is_active")
    .in("id", photoIds)
    .eq("is_active", true);
  const photoById = new Map((photos ?? []).map((photo) => [photo.id, photo]));
  const talentIds = [...new Set((photos ?? []).map((photo) => photo.talent_id))];
  const { data: talents } = await admin
    .from("talents")
    .select("id, display_name, restrictions, restrictions_note, status")
    .in("id", talentIds)
    .eq("status", "active")
    .eq("is_test", false);
  const talentById = new Map((talents ?? []).map((talent) => [talent.id, talent]));

  const resolved: { talentId: string; photoId: string; photoPath: string; unit: number; name: string; restrictions: string[]; note: string | null }[] = [];
  for (const item of input.items) {
    const photo = photoById.get(item.photoId);
    const talent = photo ? talentById.get(photo.talent_id) : undefined;
    if (!photo?.storage_path || !talent) return { error: "Sepette artık satışta olmayan bir figüran var." };
    resolved.push({
      talentId: talent.id,
      photoId: photo.id,
      photoPath: photo.storage_path,
      unit: item.unit,
      name: talent.display_name,
      restrictions: talent.restrictions ?? [],
      note: talent.restrictions_note,
    });
  }
  if (new Set(resolved.map((item) => item.talentId)).size !== resolved.length) {
    return { error: "Aynı oyuncu sepette iki kez var." };
  }

  const starts = new Date();
  const ends = new Date(starts);
  ends.setMonth(ends.getMonth() + FIGURAN_MONTHS);
  const rows = resolved.map((item, index) => {
    const cut = shares(item.unit);
    return {
      contract_no: contractNo(starts, index),
      company_id: company.id,
      talent_id: item.talentId,
      photo_id: item.photoId,
      photo_path: item.photoPath,
      usage_type: "figuran" as const,
      duration_months: FIGURAN_MONTHS,
      project_name: project,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      unit_price: item.unit,
      total_price: item.unit,
      talent_share: cut.talent,
      agency_share: cut.agency,
      restrictions: item.restrictions,
      restrictions_note: item.note,
      talent_name: item.name,
      company_name: company.company_name,
      company_tax_number: company.tax_number,
      company_tax_office: company.tax_office,
      company_address: company.address,
      ...(input.batchId ? { batch_id: input.batchId } : {}),
    };
  });

  let inserted = await admin.from("purchases").insert(rows).select("id, talent_id");
  if (inserted.error?.message.includes("contract_no")) {
    for (let index = 0; index < rows.length; index++) rows[index].contract_no = contractNo(starts, index + 40);
    inserted = await admin.from("purchases").insert(rows).select("id, talent_id");
  }
  if (inserted.error || !inserted.data?.length) return { error: inserted.error?.message || "Satın alma kaydı açılamadı." };
  return {
    ids: inserted.data.map((row) => row.id),
    talentIds: inserted.data.map((row) => row.talent_id).filter((id): id is string => Boolean(id)),
  };
}
