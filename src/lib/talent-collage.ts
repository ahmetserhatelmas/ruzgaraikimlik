import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { renderCollage } from "@/lib/collage";
import { deleteImage, imageIdFromUrl, uploadImage } from "@/lib/cloudflare";

type Photo = {
  id: string;
  storage_path: string;
  price: number;
  sort_order: number;
  is_active: boolean;
  is_collage: boolean;
  created_at: string;
};

async function loadPhoto(supabase: SupabaseClient, path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    const res = await fetch(path, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error("indirilemedi");
    return Buffer.from(await res.arrayBuffer());
  }
  const { data, error } = await supabase.storage.from("talent-photos").download(path);
  if (error || !data) throw new Error("indirilemedi");
  return Buffer.from(await data.arrayBuffer());
}

async function dropUnused(supabase: SupabaseClient, path: string) {
  const { count } = await supabase.from("purchases").select("id", { count: "exact", head: true }).eq("photo_path", path);
  if (count) return;
  const imageId = imageIdFromUrl(path);
  if (imageId) await deleteImage(imageId).catch(() => undefined);
  else await supabase.storage.from("talent-photos").remove([path]);
}

export async function rebuildTalentCollage(supabase: SupabaseClient, talentId: string) {
  const { data, error } = await supabase
    .from("talent_photos")
    .select("id, storage_path, price, sort_order, is_active, is_collage, created_at")
    .eq("talent_id", talentId);
  if (error) return { made: false, error: error.message.includes("is_collage") ? "Kolaj alanı hazır değil." : error.message };

  const photos = (data ?? []) as Photo[];
  const sources = photos
    .filter((photo) => !photo.is_collage && photo.is_active && photo.storage_path)
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
  const existing = photos.find((photo) => photo.is_collage);

  if (sources.length < 2) {
    if (existing) {
      await supabase.from("talent_photos").delete().eq("id", existing.id);
      await dropUnused(supabase, existing.storage_path);
    }
    return { made: false };
  }

  let buffers: Buffer[];
  try {
    buffers = await Promise.all(
      sources.map(async (photo) => {
        return loadPhoto(supabase, photo.storage_path);
      }),
    );
  } catch {
    return { made: false, error: "Kolaj için fotoğraflar alınamadı." };
  }

  let uploaded: { id: string; url: string };
  try {
    uploaded = await uploadImage(await renderCollage(buffers));
  } catch (cause) {
    return { made: false, error: cause instanceof Error ? cause.message : "Kolaj yüklenemedi." };
  }

  if (existing) {
    const { error: updateError } = await supabase
      .from("talent_photos")
      .update({ storage_path: uploaded.url, title: "Kolaj", sort_order: 1000 })
      .eq("id", existing.id);
    if (updateError) {
      await deleteImage(uploaded.id).catch(() => undefined);
      return { made: false, error: updateError.message };
    }
    if (existing.storage_path !== uploaded.url) await dropUnused(supabase, existing.storage_path);
    return { made: true };
  }

  const { error: insertError } = await supabase.from("talent_photos").insert({
    talent_id: talentId,
    storage_path: uploaded.url,
    price: Number(sources[0].price),
    title: "Kolaj",
    is_collage: true,
    is_active: true,
    sort_order: 1000,
  });
  if (insertError) {
    await deleteImage(uploaded.id).catch(() => undefined);
    return { made: false, error: insertError.message };
  }
  return { made: true };
}
