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
