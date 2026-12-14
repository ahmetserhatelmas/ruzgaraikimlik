import "server-only";

export type MediaKind = "photo" | "video" | "voice";

function credentials() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    throw new Error("Cloudflare ayarı yok. CLOUDFLARE_ACCOUNT_ID ve CLOUDFLARE_API_TOKEN ekleyin.");
  }
  return { accountId, token };
}

async function cf(path: string, init?: RequestInit) {
  const { accountId, token } = credentials();
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}${path}`, {
    ...init,
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(12000),
    headers: { Authorization: `Bearer ${token}`, ...(init?.headers ?? {}) },
  });
  const json = (await res.json()) as {
    success: boolean;
    errors?: { message: string }[];
    result: Record<string, unknown>;
  };
  if (!json.success) {
    throw new Error(json.errors?.map((e) => e.message).join(" ") || "Cloudflare isteği başarısız.");
  }
  return json.result;
}

export async function createDirectUpload(kind: MediaKind, talentId: string) {
  if (kind === "photo") {
    const body = new FormData();
    body.append("requireSignedURLs", "false");
    body.append("metadata", JSON.stringify({ talentId }));
    const result = await cf("/images/v2/direct_upload", { method: "POST", body });
    return { uploadURL: String(result.uploadURL), id: String(result.id) };
  }

  const result = await cf("/stream/direct_upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      maxDurationSeconds: kind === "voice" ? 600 : 3600,
      requireSignedURLs: false,
      meta: { talentId, kind, name: kind === "voice" ? "Ses videosu" : "Video" },
    }),
  });
  return { uploadURL: String(result.uploadURL), id: String(result.uid) };
}

export async function uploadImage(bytes: Buffer) {
  const { accountId, token } = credentials();
  const body = new FormData();
  body.append("file", new File([Uint8Array.from(bytes)], "kolaj.jpg", { type: "image/jpeg" }));
  body.append("requireSignedURLs", "false");
  body.append("metadata", JSON.stringify({ kind: "collage" }));
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/images/v1`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body,
    signal: AbortSignal.timeout(60_000),
  });
  const json = (await res.json()) as {
    success: boolean;
    errors?: { message: string }[];
    result?: { id?: string; variants?: string[] };
  };
  if (!json.success || !json.result?.id || !json.result.variants?.[0]) {
    throw new Error(json.errors?.map((error) => error.message).join(" ") || "Kolaj yüklenemedi.");
  }
  return { id: json.result.id, url: json.result.variants[0] };
}

export async function imageDeliveryUrl(imageId: string) {
  const result = await cf(`/images/v1/${imageId}`);
  const variants = result.variants as string[] | undefined;
  const url = variants?.[0];
  if (!url) throw new Error("Fotoğraf adresi alınamadı.");
  return url;
}

export async function deleteImage(imageId: string) {
  await cf(`/images/v1/${imageId}`, { method: "DELETE" });
}

export async function deleteStreamVideo(uid: string) {
  await cf(`/stream/${uid}`, { method: "DELETE" });
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

async function streamDownload(uid: string) {
  try {
    const downloads = await cf(`/stream/${uid}/downloads`);
    const current = downloads.default as { status?: string; percentComplete?: number | string } | undefined;
    if (current?.status) return current;
  } catch {
    // İndirme henüz yok.
  }
  try {
    const created = await cf(`/stream/${uid}/downloads`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    return created.default as { status?: string; percentComplete?: number | string } | undefined;
  } catch {
    return undefined;
  }
}

export async function streamReadiness(uid: string) {
  const video = await cf(`/stream/${uid}`);
  const status = video.status as { state?: string; pctComplete?: string } | undefined;
  const encoding = clampPercent(Number(status?.pctComplete ?? 0));
  if (status?.state !== "ready") {
    return { ready: false, percent: encoding, downloadReady: false, downloadPercent: 0 };
  }

  const item = await streamDownload(uid);
  return {
    ready: true,
    percent: 100,
    downloadReady: item?.status === "ready",
    downloadPercent: clampPercent(Number(item?.percentComplete ?? 0)),
  };
}

export async function ensureStreamDownload(uid: string) {
  try {
    await cf(`/stream/${uid}/downloads`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
  } catch {
    // İndirme zaten açıldıysa veya video hâlâ işleniyorsa oynatıcı sonra dener.
  }
}

export function imageIdFromUrl(url: string) {
  if (!url.includes("imagedelivery.net")) return null;
  const parts = url.split("/").filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 2] : null;
}
