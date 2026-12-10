import { GENDER_LABEL } from "@/lib/format";
import { nationalityOf } from "@/lib/nationalities";
import { RESTRICTIONS, restrictionLabel } from "@/lib/restrictions";

export type FiguranFilters = {
  gender: "" | "kadin" | "erkek" | "diger";
  city: string;
  nationality: string;
  ageMin: number | null;
  ageMax: number | null;
  allowed: string[];
};

const ALLOWED = new Set<string>(RESTRICTIONS.map((item) => item.code));

function ageOf(value: string) {
  if (!value) return null;
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return null;
  return Math.min(120, Math.max(0, n));
}

function genderOf(value: string): FiguranFilters["gender"] {
  return value === "kadin" || value === "erkek" || value === "diger" ? value : "";
}

export function emptyFilters(): FiguranFilters {
  return { gender: "", city: "", nationality: "", ageMin: null, ageMax: null, allowed: [] };
}

export function filtersFromForm(form: FormData): FiguranFilters {
  const allowed = [...new Set(form.getAll("serbest").map((item) => String(item)))].filter((code) => ALLOWED.has(code));
  return {
    gender: genderOf(String(form.get("cinsiyet") ?? "").trim()),
    city: String(form.get("sehir") ?? "").trim().slice(0, 80),
    nationality: nationalityOf(String(form.get("uyruk") ?? "").trim()),
    ageMin: ageOf(String(form.get("yas_min") ?? "").trim()),
    ageMax: ageOf(String(form.get("yas_max") ?? "").trim()),
    allowed,
  };
}

export function filtersFromSearch(sp: Record<string, string | string[] | undefined>): FiguranFilters {
  const one = (key: string) => {
    const value = sp[key];
    return typeof value === "string" ? value : "";
  };
  const many = sp.serbest;
  const list = Array.isArray(many) ? many : many ? [many] : [];
  return filtersFromForm(
    (() => {
      const form = new FormData();
      if (one("cinsiyet")) form.set("cinsiyet", one("cinsiyet"));
      if (one("sehir")) form.set("sehir", one("sehir"));
      if (one("uyruk")) form.set("uyruk", one("uyruk"));
      if (one("yas_min")) form.set("yas_min", one("yas_min"));
      if (one("yas_max")) form.set("yas_max", one("yas_max"));
      for (const code of list) if (typeof code === "string") form.append("serbest", code);
      return form;
    })(),
  );
}

export function filtersFromJson(value: unknown): FiguranFilters {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const allowed = Array.isArray(raw.allowed) ? raw.allowed.map((item) => String(item)) : [];
  const form = new FormData();
  if (typeof raw.gender === "string") form.set("cinsiyet", raw.gender);
  if (typeof raw.city === "string") form.set("sehir", raw.city);
  if (typeof raw.nationality === "string") form.set("uyruk", raw.nationality);
  if (typeof raw.ageMin === "number") form.set("yas_min", String(raw.ageMin));
  if (typeof raw.ageMax === "number") form.set("yas_max", String(raw.ageMax));
  for (const code of allowed) form.append("serbest", code);
  return filtersFromForm(form);
}

export function filterChips(filters: FiguranFilters) {
  const chips: string[] = [];
  if (filters.gender) chips.push(GENDER_LABEL[filters.gender] ?? filters.gender);
  if (filters.city) chips.push(filters.city);
  if (filters.nationality) chips.push(filters.nationality);
  if (filters.ageMin != null && filters.ageMax != null) chips.push(`${filters.ageMin}–${filters.ageMax} yaş`);
  else if (filters.ageMin != null) chips.push(`En az ${filters.ageMin} yaş`);
  else if (filters.ageMax != null) chips.push(`En fazla ${filters.ageMax} yaş`);
  for (const code of filters.allowed) chips.push(`İzni olsun: ${restrictionLabel(code)}`);
  if (!chips.length) chips.push("Tüm satıştaki figüranlar");
  return chips;
}

export function filtersToQuery(filters: FiguranFilters, extra?: Record<string, string>) {
  const query = new URLSearchParams();
  if (filters.gender) query.set("cinsiyet", filters.gender);
  if (filters.city) query.set("sehir", filters.city);
  if (filters.nationality) query.set("uyruk", filters.nationality);
  if (filters.ageMin != null) query.set("yas_min", String(filters.ageMin));
  if (filters.ageMax != null) query.set("yas_max", String(filters.ageMax));
  for (const code of filters.allowed) query.append("serbest", code);
  if (extra) for (const [key, value] of Object.entries(extra)) query.set(key, value);
  const text = query.toString();
  return text ? `?${text}` : "";
}
