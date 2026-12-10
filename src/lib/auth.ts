import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

export const HOME_BY_ROLE: Record<Role, string> = {
  talent: "/oyuncu",
  company: "/firma",
  admin: "/admin",
};

export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return { supabase, user, profile };
}

/** Rol uyuşmazsa kullanıcıyı kendi paneline yönlendirir. Admin her yere girebilir. */
export async function requireRole(role: Role) {
  const session = await getSession();
  if (!session.user || !session.profile) redirect("/giris");
  if (session.profile.role !== role && session.profile.role !== "admin") {
    redirect(HOME_BY_ROLE[session.profile.role]);
  }
  return session as typeof session & { user: NonNullable<typeof session.user>; profile: Profile };
}

/** Admin her zaman açık. Kolon henüz yoksa mevcut firmalar kilitlenmesin. */
export async function companyIsApproved(
  supabase: Awaited<ReturnType<typeof getSession>>["supabase"],
  userId: string,
  role: Role,
) {
  if (role === "admin") return true;
  const { data, error } = await supabase.from("companies").select("approved").eq("id", userId).maybeSingle();
  if (error) return true;
  return Boolean(data?.approved);
}

export async function signedPhotoUrls(paths: string[]) {
  const map: Record<string, string> = {};
  const stored: string[] = [];
  for (const path of paths) {
    if (path.startsWith("https://") || path.startsWith("http://")) map[path] = path;
    else stored.push(path);
  }
  if (stored.length === 0) return map;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("talent-photos").createSignedUrls(stored, 60 * 60);
  data?.forEach((d) => {
    if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
  });
  return map;
}
