import { NextResponse } from "next/server";
import sharp from "sharp";
import { getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const STORAGE_PATH = /^[0-9a-f-]{36}\/[^/]+\.(jpe?g|png|webp)$/i;

export async function GET(request: Request) {
  const { user, profile } = await getSession();
  if (!user || !profile || (profile.role !== "admin" && profile.role !== "company")) {
    return new NextResponse("Yetkisiz.", { status: 401 });
  }

  const src = new URL(request.url).searchParams.get("src") ?? "";
  const original = await loadOriginal(src);
  if (!original) return new NextResponse("Fotoğraf yok.", { status: 404 });

  const thumb = await sharp(original)
    .rotate()
    .resize(640, 854, { fit: "cover", withoutEnlargement: true })
    .jpeg({ quality: 68, progressive: false })
    .toBuffer();

  return new NextResponse(new Uint8Array(thumb), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "private, max-age=86400",
    },
  });
}

async function loadOriginal(src: string) {
  if (src.startsWith("https://imagedelivery.net/") && !src.includes("..")) {
    const file = await fetch(src, { cache: "no-store" });
    if (!file.ok) return null;
    return Buffer.from(await file.arrayBuffer());
  }
  if (!STORAGE_PATH.test(src)) return null;
  const { data, error } = await createAdminClient().storage.from("talent-photos").download(src);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}
