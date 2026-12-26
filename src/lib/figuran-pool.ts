import "server-only";
import { ageFrom } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { filterChips, filtersFromJson, type FiguranFilters } from "@/lib/figuran-filters";

export type FiguranCandidate = {
  talentId: string;
  photoId: string;
  photoPath: string;
  name: string;
  restrictions: string[];
  restrictionsNote: string | null;
};

type PhotoRow = {
  id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
  is_active: boolean;
  is_collage?: boolean;
};

type TalentRow = {
  id: string;
  display_name: string;
  birth_year: number | null;
  gender: string | null;
  city: string | null;
  nationality: string | null;
  restrictions: string[] | null;
  restrictions_note: string | null;
  talent_photos: PhotoRow[] | null;
};

function covers(photos: PhotoRow[] | PhotoRow | null | undefined) {
  const list = !photos ? [] : Array.isArray(photos) ? photos : [photos];
  return list
    .filter((photo) => photo.is_active && photo.storage_path)
    .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));
}

function matches(talent: TalentRow, filters: FiguranFilters) {
  const photos = covers(talent.talent_photos);
  if (!photos.length) return null;
  if (filters.gender && talent.gender !== filters.gender) return null;
  if (filters.nationality && talent.nationality !== filters.nationality) return null;
  if (filters.city) {
    const city = (talent.city ?? "").toLocaleLowerCase("tr");
    if (!city.includes(filters.city.toLocaleLowerCase("tr"))) return null;
  }
  const age = ageFrom(talent.birth_year);
  if (filters.ageMin != null && (age ?? 0) < filters.ageMin) return null;
  if (filters.ageMax != null && (age ?? 999) > filters.ageMax) return null;
  const bans = new Set(talent.restrictions ?? []);
  if (filters.allowed.some((code) => bans.has(code))) return null;
  const cover = photos.find((photo) => !photo.is_collage) ?? photos[0];
  return {
    talentId: talent.id,
    photoId: cover.id,
    photoPath: cover.storage_path,
    name: talent.display_name,
    restrictions: talent.restrictions ?? [],
    restrictionsNote: talent.restrictions_note,
  } satisfies FiguranCandidate;
}

async function excludedTalentIds(companyId: string) {
  const admin = createAdminClient();
  const { data: picked } = await admin.from("cart_lines").select("talent_id").eq("company_id", companyId).eq("kind", "picked");
  const ids = new Set<string>();
  for (const row of picked ?? []) if (row.talent_id) ids.add(row.talent_id);
  return ids;
}

export async function matchFiguran(companyId: string, filters: FiguranFilters) {
  const admin = createAdminClient();
  const [{ data }, excluded] = await Promise.all([
    admin
      .from("talents")
      .select("id, display_name, birth_year, gender, city, nationality, restrictions, restrictions_note, talent_photos(id, storage_path, sort_order, created_at, is_active, is_collage)")
      .eq("status", "active")
      .eq("is_test", false)
      .returns<TalentRow[]>(),
    excludedTalentIds(companyId),
  ]);
  const found: FiguranCandidate[] = [];
  for (const talent of data ?? []) {
    if (excluded.has(talent.id)) continue;
    const candidate = matches(talent, filters);
    if (candidate) found.push(candidate);
  }
  return found;
}

export async function countFiguran(companyId: string, filters: FiguranFilters) {
  const found = await matchFiguran(companyId, filters);
  return found.length;
}

export function takeRandom<T>(items: T[], count: number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const current = copy[i];
    copy[i] = copy[j];
    copy[j] = current;
  }
  return copy.slice(0, Math.max(0, Math.min(count, copy.length)));
}

export type CartBlind = {
  lineId: string;
  requested: number;
  available: number;
  count: number;
  chips: string[];
  filters: FiguranFilters;
};

export type CartPicked = {
  lineId: string;
  talentId: string;
  photoId: string;
  name: string;
  photoPath: string;
  meta: string;
  restrictions: string[];
  available: boolean;
  bought: boolean;
};

export async function loadCart(companyId: string) {
  const admin = createAdminClient();
  const { data: lines } = await admin
    .from("cart_lines")
    .select("id, kind, talent_id, photo_id, requested_count, filters, created_at")
    .eq("company_id", companyId)
    .order("created_at", { ascending: true });

  const pickedLines = (lines ?? []).filter((line) => line.kind === "picked" && line.talent_id);
  const blindLine = (lines ?? []).find((line) => line.kind === "blind");
  const talentIds = pickedLines.map((line) => line.talent_id as string);

  const [{ data: talents }, { data: purchases }] = talentIds.length
    ? await Promise.all([
        admin
          .from("talents")
          .select("id, display_name, birth_year, gender, city, nationality, restrictions, status, is_test, talent_photos(id, storage_path, sort_order, created_at, is_active, is_collage)")
          .in("id", talentIds)
          .returns<(TalentRow & { status: string; is_test: boolean })[]>(),
        admin.from("purchases").select("talent_id").eq("company_id", companyId).in("talent_id", talentIds),
      ])
    : [{ data: [] as (TalentRow & { status: string; is_test: boolean })[] }, { data: [] as { talent_id: string | null }[] }];

  const byId = new Map((talents ?? []).map((talent) => [talent.id, talent]));
  const bought = new Set((purchases ?? []).map((row) => row.talent_id).filter((id): id is string => Boolean(id)));
  const picked: CartPicked[] = [];
  for (const line of pickedLines) {
    const talent = byId.get(line.talent_id as string);
    const photos = covers(talent?.talent_photos ?? null);
    const chosen = photos.find((photo) => photo.id === line.photo_id) ?? photos[0];
    if (!talent || !chosen) {
      picked.push({
        lineId: line.id,
        talentId: line.talent_id as string,
        photoId: "",
        name: talent?.display_name || "Oyuncu",
        photoPath: "",
        meta: "Artık satışta değil",
        restrictions: [],
        available: false,
        bought: bought.has(line.talent_id as string),
      });
      continue;
    }
    const age = ageFrom(talent.birth_year);
    picked.push({
      lineId: line.id,
      talentId: talent.id,
      photoId: chosen.id,
      name: talent.display_name,
      photoPath: chosen.storage_path,
      meta: [age && `${age} yaş`, talent.nationality, talent.city].filter(Boolean).join(" · "),
      restrictions: talent.restrictions ?? [],
      available: talent.status === "active" && !talent.is_test,
      bought: bought.has(talent.id),
    });
  }

  let blind: CartBlind | null = null;
  if (blindLine) {
    const filters = filtersFromJson(blindLine.filters);
    const available = await countFiguran(companyId, filters);
    const requested = Math.max(0, Number(blindLine.requested_count) || 0);
    blind = {
      lineId: blindLine.id,
      requested,
      available,
      count: Math.min(requested, available),
      chips: filterChips(filters),
      filters,
    };
  }

  return { blind, picked };
}
