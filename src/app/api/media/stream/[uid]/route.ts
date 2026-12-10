import { NextResponse } from "next/server";
import { companyIsApproved, getSession } from "@/lib/auth";
import { streamReadiness } from "@/lib/cloudflare";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, context: { params: Promise<{ uid: string }> }) {
  const { uid } = await context.params;
  const { user, profile, supabase } = await getSession();
  if (!user || !profile) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });

  const { data: video } = await createAdminClient()
    .from("talent_videos")
    .select("talent_id")
    .eq("stream_uid", uid)
    .maybeSingle();
  if (!video) return NextResponse.json({ error: "Video yok." }, { status: 404 });

  const allowed =
    profile.role === "admin" ||
    video.talent_id === user.id ||
    (profile.role === "company" && (await companyIsApproved(supabase, user.id, profile.role)));
  if (!allowed) return NextResponse.json({ error: "Yetkisiz." }, { status: 401 });

  try {
    return NextResponse.json(await streamReadiness(uid), {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Durum alınamadı.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
