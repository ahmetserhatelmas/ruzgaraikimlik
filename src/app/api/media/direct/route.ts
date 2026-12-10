import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createDirectUpload, type MediaKind } from "@/lib/cloudflare";

const KINDS = new Set<MediaKind>(["photo", "video", "voice"]);

export async function POST(request: Request) {
  const { profile } = await getSession();
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { kind?: MediaKind; talentId?: string } | null;
  if (!body?.talentId || !body.kind || !KINDS.has(body.kind)) {
    return NextResponse.json({ error: "Eksik bilgi." }, { status: 400 });
  }

  try {
    const upload = await createDirectUpload(body.kind, body.talentId);
    return NextResponse.json(upload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Yükleme hazırlanamadı.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
