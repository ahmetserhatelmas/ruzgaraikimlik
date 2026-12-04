const tl = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export const formatTL = (n: number) => tl.format(Number(n));

export const formatDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });

const istanbul = "Europe/Istanbul";

export const slotDayKey = (d: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: istanbul, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d));

export const slotDayLabel = (d: string | Date) =>
  new Intl.DateTimeFormat("tr-TR", { timeZone: istanbul, weekday: "long", day: "numeric", month: "long" }).format(new Date(d));

export const slotTimeLabel = (d: string | Date) =>
  new Intl.DateTimeFormat("tr-TR", { timeZone: istanbul, hour: "2-digit", minute: "2-digit" }).format(new Date(d));

export const formatDateTime = (d: string | Date) =>
  new Date(d).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const ageFrom = (birthYear: number | null) =>
  birthYear ? new Date().getFullYear() - birthYear : null;

export const GENDER_LABEL: Record<string, string> = {
  kadin: "Kadın",
  erkek: "Erkek",
  diger: "Diğer",
};
