import type { UsageType } from "./types";

// Veritabanındaki purchase_photo() fonksiyonuyla aynı katsayılar olmalı.
export const DURATIONS = [
  { months: 3, label: "3 ay", multiplier: 1 },
  { months: 6, label: "6 ay", multiplier: 1.7 },
  { months: 12, label: "12 ay", multiplier: 3 },
  { months: 24, label: "24 ay", multiplier: 5 },
] as const;

export const USAGE_TYPES: { value: UsageType; label: string; multiplier: number; hint: string }[] = [
  { value: "figuran", label: "AI Figüran", multiplier: 1, hint: "Arka plan, kalabalık ve destek sahneler" },
  { value: "oyuncu", label: "AI Oyuncu", multiplier: 2, hint: "Ön planda, konuşan / ana karakter" },
];

export const TALENT_SHARE = 0.8;
export const AGENCY_SHARE = 0.2;

export function calcPrice(basePrice: number, usage: UsageType, months: number) {
  const d = DURATIONS.find((x) => x.months === months)?.multiplier ?? 1;
  const u = USAGE_TYPES.find((x) => x.value === usage)?.multiplier ?? 1;
  const total = Math.round(basePrice * d * u * 100) / 100;
  const talent = Math.round(total * TALENT_SHARE * 100) / 100;
  return { total, talent, agency: Math.round((total - talent) * 100) / 100 };
}
