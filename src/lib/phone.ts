// Türk numaraları son 10 hane ile eşleşir: 05xx, 5xx, +90 5xx aynıdır.
// Yabancı numaralar + ya da 00 ile ülke koduyla yazılır ve tüm haneleriyle eşleşir.
export function phoneKey(value: string | null | undefined) {
  const raw = (value ?? "").trim();
  let digits = raw.replace(/\D/g, "");
  const international = raw.startsWith("+") || digits.startsWith("00");
  if (digits.startsWith("00")) digits = digits.slice(2);

  if (international && !digits.startsWith("90")) {
    return digits.length >= 8 && digits.length <= 15 ? digits : "";
  }
  if (digits.length === 12 && digits.startsWith("90")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.length === 10 ? digits : "";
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
