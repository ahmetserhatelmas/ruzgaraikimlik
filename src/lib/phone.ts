// 05xx, 5xx, +90 5xx aynı numaradır. Karşılaştırma son 10 hane ile yapılır.
export function phoneKey(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

// Supabase girişi e-posta ister. E-postası olmayan oyuncuya telefondan türetilmiş, kimseye gitmeyen bir adres verilir.
export const PHONE_LOGIN_DOMAIN = "telefon.ruzgaraicast.com";

export function phoneLoginEmail(value: string) {
  const key = phoneKey(value);
  return key ? `tel${key}@${PHONE_LOGIN_DOMAIN}` : "";
}

export function isPhoneLoginEmail(email: string | null | undefined) {
  return Boolean(email?.endsWith(`@${PHONE_LOGIN_DOMAIN}`));
}
