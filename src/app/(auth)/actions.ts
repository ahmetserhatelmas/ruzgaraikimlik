"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { HOME_BY_ROLE } from "@/lib/auth";
import { phoneKey, phoneLoginEmail } from "@/lib/phone";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Role } from "@/lib/types";

export type FormState = { error?: string; message?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const tab = str(form, "tab") === "firma" ? "company" : "talent";
  const next = str(form, "next");
  const supabase = await createClient();

  // Oyuncu e-postası yoksa telefonla girer. Giriş adresi telefondan bulunur.
  const typed = str(form, "email");
  let loginEmail = typed;
  if (tab === "talent" && !typed.includes("@")) {
    const key = phoneKey(typed);
    if (!key) return { error: "E-posta, telefon veya şifre hatalı." };
    const admin = createAdminClient();
    const { data: rows } = await admin.from("profiles").select("phone").eq("role", "talent").is("email", null).returns<{ phone: string | null }[]>();
    if (!(rows ?? []).some((row) => phoneKey(row.phone) === key)) return { error: "E-posta, telefon veya şifre hatalı." };
    loginEmail = phoneLoginEmail(typed);
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: loginEmail,
    password: str(form, "password"),
  });
  if (error || !data.user) return { error: "E-posta, telefon veya şifre hatalı." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single<{ role: Role }>();
  const role = profile?.role ?? "talent";

  if (role !== "admin" && role !== tab) {
    await supabase.auth.signOut();
    return {
      error:
        role === "company"
          ? "Bu bir firma hesabı. Lütfen “Firma girişi” sekmesini kullanın."
          : "Bu bir oyuncu hesabı. Lütfen “Oyuncu girişi” sekmesini kullanın.",
    };
  }

  redirect(next.startsWith("/") && !next.startsWith("//") ? next : HOME_BY_ROLE[role]);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (str(form, "tip") !== "firma") {
    return { error: "Oyuncu hesabı buradan açılmaz. Ana sayfadan çekim randevusu alın." };
  }
  const role = "company" as const;
  const password = str(form, "password");
  if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı." };
  if (!form.get("kvkk")) return { error: "Devam etmek için aydınlatma metnini onaylamalısınız." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: str(form, "email"),
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        role,
        full_name: str(form, "full_name"),
        phone: str(form, "phone"),
        city: str(form, "city"),
        company_name: str(form, "company_name"),
        tax_number: str(form, "tax_number"),
      },
    },
  });

  if (error) {
    return {
      error: error.message.includes("registered")
        ? "Bu e-posta ile zaten bir hesap var."
        : "Kayıt oluşturulamadı: " + error.message,
    };
  }

  if (data.session) redirect(HOME_BY_ROLE[role]);
  return { message: "Neredeyse bitti! E-postana gelen bağlantıya tıklayarak hesabını doğrula." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
