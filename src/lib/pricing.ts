import type { UsageType } from "./types";

// Veritabanındaki purchase_photo() fonksiyonuyla aynı katsayılar olmalı.
export const DURATIONS = [
  { months: 3, label: "3 ay", multiplier: 1 / 3 },
  { months: 6, label: "6 ay", multiplier: 1.7 / 3 },
  { months: 12, label: "12 ay", multiplier: 1 },
  { months: 24, label: "24 ay", multiplier: 5 / 3 },
] as const;

export const FIGURAN_PRICE = 2000;
export const FIGURAN_MONTHS = 12;
export const FIGURAN_PICKED_PRICE = Math.round(FIGURAN_PRICE * 1.3);
export const MEDIA_PRICE = 5000;
export const MEDIA_MONTHS = 12;

export function licenseSpan(months: number) {
  if (months > 0 && months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "1 yıl" : `${years} yıl`;
  }
  return `${months} ay`;
}

export const USAGE_TYPES: { value: UsageType; label: string; multiplier: number; hint: string }[] = [
  { value: "figuran", label: "AI Figüran", multiplier: 1, hint: "Profili görerek seçilir" },
  { value: "oyuncu", label: "AI Oyuncu", multiplier: 2, hint: "Ön planda, konuşan / ana karakter" },
];

export const TALENT_SHARE = 0.8;
export const AGENCY_SHARE = 0.2;

export function isMediaLicense(purchase: {
  includes_media?: boolean;
  total_price: number;
  unit_price: number;
  duration_months: number;
}) {
  if (purchase.includes_media) return true;
  return (
    purchase.duration_months === MEDIA_MONTHS &&
    Math.round(Number(purchase.total_price)) === MEDIA_PRICE &&
    Math.round(Number(purchase.unit_price)) === MEDIA_PRICE
  );
}

export function usageLabel(
  usage: UsageType,
  purchase?: { includes_media?: boolean; total_price: number; unit_price: number; duration_months: number },
) {
  if (purchase && isMediaLicense(purchase)) return "Video ve ses";
  return USAGE_TYPES.find((item) => item.value === usage)?.label ?? usage;
}

export function calcPrice(basePrice: number, usage: UsageType | "medya", months: number) {
  if (usage === "medya") {
    const total = MEDIA_PRICE;
    const talent = Math.round(total * TALENT_SHARE * 100) / 100;
    return { total, talent, agency: Math.round((total - talent) * 100) / 100 };
  }
  if (usage === "figuran") {
    const total = FIGURAN_PRICE;
    const talent = Math.round(total * TALENT_SHARE * 100) / 100;
    return { total, talent, agency: Math.round((total - talent) * 100) / 100 };
  }
  const d = DURATIONS.find((x) => x.months === months)?.multiplier ?? 1;
  const u = USAGE_TYPES.find((x) => x.value === usage)?.multiplier ?? 1;
  const total = Math.round(basePrice * d * u * 100) / 100;
  const talent = Math.round(total * TALENT_SHARE * 100) / 100;
  return { total, talent, agency: Math.round((total - talent) * 100) / 100 };
}
