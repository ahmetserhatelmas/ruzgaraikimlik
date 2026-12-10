import { NextResponse } from "next/server";
import { companyIsApproved, getSession } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { streamAudioUrl } from "@/lib/stream";

export async function GET(_request: Request, context: { params: Promise<{ uid: string }> }) {
  const { uid } = await context.params;
  const { user, profile, supabase } = await getSession();
  if (!user || !profile) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });

  const { data: video } = await createAdminClient()
    .from("talent_videos")
    .select("talent_id")
    .eq("stream_uid", uid)
    .eq("kind", "voice")
    .maybeSingle();
  if (!video) return NextResponse.json({ error: "Ses yok." }, { status: 404 });

  const allowed =
    profile.role === "admin" ||
    video.talent_id === user.id ||
    (profile.role === "company" && (await companyIsApproved(supabase, user.id, profile.role)));
  if (!allowed) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });

  const upstream = await fetch(streamAudioUrl(uid), { cache: "no-store" });
  if (!upstream.ok || !upstream.body) return NextResponse.json({ error: "Ses henüz hazır değil." }, { status: 404 });

  return new NextResponse(upstream.body, {
    headers: {
      "content-type": "video/mp4",
      "cache-control": "private, max-age=3600",
    },
  });
}
