import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { ensureStreamDownload } from "@/lib/cloudflare";
import { createAdminClient } from "@/lib/supabase/admin";
import { licensePhotoPaths } from "@/lib/license-photos";
import { isMediaLicense } from "@/lib/pricing";
import { audioOnlyM4a } from "@/lib/audio-file";
import { streamAudioUrl } from "@/lib/stream";
import type { Purchase } from "@/lib/types";

const KINDS = new Set(["photo", "video", "voice"]);

function slug(name: string) {
  return name
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ı", "i")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "oyuncu";
}

function attachment(name: string) {
  return `attachment; filename="${name}"`;
}

async function ownedLicense(purchaseId: string) {
  const { user, profile } = await getSession();
  if (!user || profile?.role !== "company") return null;
  const { data } = await createAdminClient()
    .from("purchases")
    .select("*")
    .eq("id", purchaseId)
    .maybeSingle<Purchase>();
  if (!data || data.company_id !== user.id || !isMediaLicense(data)) return null;
  if (!data.talent_id || new Date(data.ends_at) <= new Date()) return null;
  return data;
}

export async function GET(request: Request, context: { params: Promise<{ purchaseId: string; kind: string }> }) {
  const { purchaseId, kind } = await context.params;
  if (!KINDS.has(kind)) return new NextResponse("Dosya türü geçersiz.", { status: 404 });

  const purchase = await ownedLicense(purchaseId);
  if (!purchase) return new NextResponse("Bu dosyayı indirme hakkınız yok.", { status: 403 });

  const base = slug(purchase.talent_name);
  if (kind === "photo") {
    const asked = Number(new URL(request.url).searchParams.get("n") || "1");
    return sendPhoto(purchase, base, Number.isInteger(asked) && asked > 0 ? asked : 1);
  }
  const asked = Number(new URL(request.url).searchParams.get("n") || "1");
  return sendStream(purchase.talent_id!, kind === "voice" ? "voice" : "video", base, Number.isInteger(asked) && asked > 0 ? asked : 1);
}

async function sendPhoto(purchase: Purchase, base: string, index: number) {
  const { data: photos } = await createAdminClient()
    .from("talent_photos")
    .select("storage_path, sort_order, created_at")
    .eq("talent_id", purchase.talent_id!)
    .eq("is_active", true);
  const paths = licensePhotoPaths(photos ?? [], purchase.photo_path);
  let url = paths[index - 1];
  if (!url) return new NextResponse("Fotoğraf bulunamadı.", { status: 404 });
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    const { data } = await createAdminClient().storage.from("talent-photos").createSignedUrl(url, 60);
    if (!data?.signedUrl) return new NextResponse("Fotoğraf bulunamadı.", { status: 404 });
    url = data.signedUrl;
  }
  const file = await fetch(url);
  if (!file.ok || !file.body) return new NextResponse("Fotoğraf indirilemedi.", { status: 404 });
  const type = file.headers.get("content-type") || "image/jpeg";
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const suffix = paths.length > 1 ? `-${index}` : "";
  return new NextResponse(file.body, {
    headers: {
      "content-type": type,
      "content-disposition": attachment(`${base}-fotograf${suffix}.${ext}`),
      "cache-control": "private, no-store",
    },
  });
}

async function sendStream(talentId: string, kind: "video" | "voice", base: string, index: number) {
  const { data } = await createAdminClient()
    .from("talent_videos")
    .select("stream_uid")
    .eq("talent_id", talentId)
    .eq("kind", kind)
    .order("created_at");
  const row = data?.[index - 1];
  if (!row?.stream_uid) return new NextResponse("Dosya bulunamadı.", { status: 404 });

  await ensureStreamDownload(row.stream_uid);
  const file = await fetch(streamAudioUrl(row.stream_uid));
  if (!file.ok || !file.body) {
    return new NextResponse("Dosya hazırlanıyor. Bir dakika sonra tekrar deneyin.", { status: 404 });
  }
  const suffix = (data?.length ?? 0) > 1 ? `-${index}` : "";
  if (kind === "video") {
    return new NextResponse(file.body, {
      headers: {
        "content-type": "video/mp4",
        "content-disposition": attachment(`${base}-video${suffix}.mp4`),
        "cache-control": "private, no-store",
      },
    });
  }

  try {
    const audio = await audioOnlyM4a(new Uint8Array(await file.arrayBuffer()));
    return new NextResponse(audio, {
      headers: {
        "content-type": "audio/mp4",
        "content-disposition": attachment(`${base}-ses${suffix}.m4a`),
        "cache-control": "private, no-store",
      },
    });
  } catch {
    return new NextResponse("Ses dosyası ayrılamadı.", { status: 500 });
  }
}
