"use server";

import { createHash, randomInt, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/(auth)/actions";
import { sendPasswordCodeEmail } from "@/lib/mail";
import { createAdminClient } from "@/lib/supabase/admin";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_MINUTES = 10;
const RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 5;

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function hashCode(email: string, code: string) {
  return createHash("sha256").update(`${email}:${code}`).digest("hex");
}

function sameHash(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function requestPasswordCode(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  if (!EMAIL.test(email)) return { error: "Geçerli bir e-posta gir." };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, full_name, email")
    .ilike("email", email)
    .limit(1)
    .maybeSingle<{ id: string; full_name: string | null; email: string | null }>();
  if (!profile?.email) return { error: "Bu e-posta ile bir hesap yok." };

  const { data: existing } = await admin
    .from("password_resets")
    .select("created_at")
    .eq("email", email)
    .maybeSingle<{ created_at: string }>();
  if (existing && Date.now() - new Date(existing.created_at).getTime() < RESEND_SECONDS * 1000) {
    return { error: "Kod az önce gönderildi. Bir dakika sonra tekrar deneyebilirsin." };
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const expires = new Date(Date.now() + CODE_MINUTES * 60 * 1000).toISOString();
  const { error } = await admin.from("password_resets").upsert({
    email,
    code_hash: hashCode(email, code),
    expires_at: expires,
    attempts: 0,
    created_at: new Date().toISOString(),
  });
  if (error) return { error: "Kod hazırlanamadı. Tekrar dene." };

  const sent = await sendPasswordCodeEmail({
    to: email,
    name: profile.full_name || "",
    code,
  });
  if (!sent.ok) {
    await admin.from("password_resets").delete().eq("email", email);
    return { error: "Kod gönderilemedi. Biraz sonra tekrar dene." };
  }

  redirect(`/sifre?e=${encodeURIComponent(email)}`);
}

export async function resetPasswordWithCode(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const code = str(form, "code").replace(/\s/g, "");
  const password = str(form, "password");
  const again = str(form, "password_again");
  if (!EMAIL.test(email)) return { error: "Geçerli bir e-posta gir." };
  if (!/^\d{6}$/.test(code)) return { error: "6 haneli kodu gir." };
  if (password.length < 8) return { error: "Yeni şifre en az 8 karakter olmalı." };
  if (password !== again) return { error: "Şifreler aynı değil." };

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("password_resets")
    .select("code_hash, expires_at, attempts")
    .eq("email", email)
    .maybeSingle<{ code_hash: string; expires_at: string; attempts: number }>();
  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    if (row) await admin.from("password_resets").delete().eq("email", email);
    return { error: "Kodun süresi dolmuş. Yeni kod iste." };
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    await admin.from("password_resets").delete().eq("email", email);
    return { error: "Çok fazla deneme oldu. Yeni kod iste." };
  }
  if (!sameHash(row.code_hash, hashCode(email, code))) {
    await admin.from("password_resets").update({ attempts: row.attempts + 1 }).eq("email", email);
    return { error: "Kod hatalı." };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .ilike("email", email)
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (!profile) return { error: "Bu e-posta ile bir hesap yok." };

  const { error } = await admin.auth.admin.updateUserById(profile.id, { password });
  if (error) return { error: "Şifre güncellenemedi. Tekrar dene." };

  await admin.from("password_resets").delete().eq("email", email);
  return { message: "Şifren güncellendi. Yeni şifrenle giriş yapabilirsin." };
}
