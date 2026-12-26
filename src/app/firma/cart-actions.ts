"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/(auth)/actions";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { filtersFromForm, filtersToQuery } from "@/lib/figuran-filters";
import { countFiguran, loadCart, matchFiguran, takeRandom } from "@/lib/figuran-pool";
import { insertFiguranPurchases } from "@/lib/figuran-purchase";
import { FIGURAN_PICKED_PRICE, FIGURAN_PRICE } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refreshCart() {
  revalidatePath("/firma", "layout");
  revalidatePath("/firma/sepet");
  revalidatePath("/firma/toplu");
  revalidatePath("/firma/satin-alimlar");
}

async function ensureCart(companyId: string) {
  const admin = createAdminClient();
  const { error } = await admin.from("company_carts").upsert({ company_id: companyId, updated_at: new Date().toISOString() });
  if (error) return { error: "Sepet açılamadı." };
  return { admin };
}

export async function countLiveFilters(form: FormData) {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) return 0;
  return countFiguran(user.id, filtersFromForm(form));
}

export async function addBlindLine(form: FormData) {
  const { supabase, user, profile } = await requireRole("company");
  const filters = filtersFromForm(form);
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    redirect(`/firma/toplu${filtersToQuery(filters, { hata: "onay" })}`);
  }
  const typed = Number.parseInt(String(form.get("adet") ?? ""), 10);
  const asked = Number.isFinite(typed) ? Math.min(500, Math.max(1, typed)) : 0;
  const available = await countFiguran(user.id, filters);
  const requested = Math.min(asked, available);
  if (requested < 1) redirect(`/firma/toplu${filtersToQuery(filters, { yok: "1" })}`);

  const cart = await ensureCart(user.id);
  if ("error" in cart) redirect(`/firma/toplu${filtersToQuery(filters, { hata: "sepet" })}`);
  await cart.admin.from("cart_lines").delete().eq("company_id", user.id).eq("kind", "blind");
  const { error } = await cart.admin.from("cart_lines").insert({
    company_id: user.id,
    kind: "blind",
    requested_count: requested,
    filters,
  });
  if (error) redirect(`/firma/toplu${filtersToQuery(filters, { hata: "sepet" })}`);
  refreshCart();
  redirect("/firma/sepet");
}

async function addPicked(companyId: string, pairs: { talentId: string; photoId: string }[]) {
  const unique = new Map<string, string>();
  for (const pair of pairs) {
    if (!UUID.test(pair.talentId) || !UUID.test(pair.photoId)) continue;
    if (!unique.has(pair.talentId)) unique.set(pair.talentId, pair.photoId);
  }
  if (!unique.size) return { error: "Sepete eklenecek figüran seçin." };

  const admin = createAdminClient();
  const talentIds = [...unique.keys()];
  const photoIds = [...unique.values()];
  const [{ data: photos }, { data: talents }, { data: existing }] = await Promise.all([
    admin.from("talent_photos").select("id, talent_id").in("id", photoIds).eq("is_active", true),
    admin.from("talents").select("id").in("id", talentIds).eq("status", "active").eq("is_test", false),
    admin.from("cart_lines").select("talent_id").eq("company_id", companyId).eq("kind", "picked").in("talent_id", talentIds),
  ]);
  const photoOk = new Set((photos ?? []).filter((photo) => unique.get(photo.talent_id) === photo.id).map((photo) => photo.talent_id));
  const talentOk = new Set((talents ?? []).map((talent) => talent.id));
  const inCart = new Set((existing ?? []).map((row) => row.talent_id));
  const fresh = talentIds.filter((id) => photoOk.has(id) && talentOk.has(id) && !inCart.has(id));
  if (!fresh.length) {
    return { error: pairs.length === 1 ? "Bu oyuncu zaten sepette." : "Seçilenler zaten sepette." };
  }

  const cart = await ensureCart(companyId);
  if ("error" in cart) return cart;
  const { error } = await cart.admin.from("cart_lines").insert(
    fresh.map((talentId) => ({
      company_id: companyId,
      kind: "picked" as const,
      talent_id: talentId,
      photo_id: unique.get(talentId),
    })),
  );
  if (error) return { error: "Sepete eklenemedi." };
  refreshCart();
  return { added: fresh.length };
}

export async function addPickedToCart(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return { error: "Hesabınızın onaylı olması lazım." };
  }
  const pairs = form.getAll("pick").map((value) => {
    const [talentId, photoId] = String(value).split("|");
    return { talentId, photoId };
  });
  const result = await addPicked(user.id, pairs);
  if ("error" in result) return result;
  return { message: "Sepete eklendi." };
}

export async function addPickedPhoto(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return { error: "Hesabınızın onaylı olması lazım." };
  }
  const photoId = String(form.get("photo_id") ?? "");
  if (!UUID.test(photoId)) return { error: "Fotoğraf seçin." };
  const admin = createAdminClient();
  const { data: photo } = await admin.from("talent_photos").select("talent_id").eq("id", photoId).eq("is_active", true).maybeSingle();
  if (!photo) return { error: "Fotoğraf bulunamadı." };
  const result = await addPicked(user.id, [{ talentId: photo.talent_id, photoId }]);
  if ("error" in result) return result;
  return { message: "Sepete eklendi." };
}

export async function clearCart() {
  const { user } = await requireRole("company");
  await createAdminClient().from("cart_lines").delete().eq("company_id", user.id);
  refreshCart();
}

export async function removePickedTalent(talentId: string) {
  const { user } = await requireRole("company");
  if (!UUID.test(talentId)) return;
  await createAdminClient().from("cart_lines").delete().eq("company_id", user.id).eq("kind", "picked").eq("talent_id", talentId);
  refreshCart();
}

export async function removeCartLine(form: FormData) {
  const { user } = await requireRole("company");
  const id = String(form.get("line_id") ?? "");
  if (UUID.test(id)) {
    await createAdminClient().from("cart_lines").delete().eq("id", id).eq("company_id", user.id);
    refreshCart();
  }
  redirect("/firma/sepet");
}

export async function checkoutCart(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return { error: "Hesabınızın onaylı olması lazım." };
  }
  if (!form.get("accept")) return { error: "Lisans şartlarını kabul edin. Her oyuncunun yasağı kendi sözleşmesine yazılır." };

  const cart = await loadCart(user.id);
  const scope = String(form.get("scope") ?? "");
  if (scope !== "blind" && scope !== "picked") return { error: "Satın alma türü seçilemedi." };

  const picked = scope === "picked"
    ? cart.picked.filter((line) => new Set(form.getAll("picked_id").map(String)).has(line.lineId))
    : [];
  if (picked.some((line) => !line.available || !line.photoId)) {
    return { error: "Sepette artık satışta olmayan bir oyuncu var. Onu çıkarıp tekrar deneyin." };
  }

  const seenBlind = Number.parseInt(String(form.get("blind_count") ?? "0"), 10);
  let blindPeople: { photoId: string }[] = [];
  if (scope === "blind" && cart.blind && seenBlind > 0) {
    const pool = await matchFiguran(user.id, cart.blind.filters);
    const live = Math.min(cart.blind.requested, pool.length);
    if (live !== seenBlind) {
      return { error: `Uyan figüran sayısı değişti, şu an ${live} kişi. Sepeti yenileyip tutarı kontrol edin.` };
    }
    blindPeople = takeRandom(pool, live).map((person) => ({ photoId: person.photoId }));
  }

  const purchaseItems = [
    ...picked.map((line) => ({ photoId: line.photoId, unit: FIGURAN_PICKED_PRICE })),
    ...blindPeople.map((person) => ({ photoId: person.photoId, unit: FIGURAN_PRICE })),
  ];
  if (!purchaseItems.length) return { error: "Sepette satın alınacak figüran yok." };

  const expected = Number(form.get("expected_total"));
  const actual = blindPeople.length * FIGURAN_PRICE + picked.length * FIGURAN_PICKED_PRICE;
  if (expected !== actual) return { error: "Sepet tutarı değişti. Sayfayı yenileyip tekrar deneyin." };

  const batchId = crypto.randomUUID();
  const created = await insertFiguranPurchases({
    companyId: user.id,
    project: String(form.get("project") ?? ""),
    batchId,
    items: purchaseItems,
  });
  if ("error" in created) return created;

  const admin = createAdminClient();
  const lineIds = [...picked.map((line) => line.lineId), ...(scope === "blind" && cart.blind && blindPeople.length ? [cart.blind.lineId] : [])];
  if (lineIds.length) await admin.from("cart_lines").delete().eq("company_id", user.id).in("id", lineIds);
  refreshCart();
  revalidatePath("/oyuncu/satislar");
  revalidatePath("/admin/satislar");
  redirect(`/firma/satin-alimlar/toplu/${batchId}?yeni=1`);
}
