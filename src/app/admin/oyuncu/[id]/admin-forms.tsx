"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { addPhoto, deleteTalentVideo, saveTalentContract, saveTalentVideo, syncTalentCollage } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { FormMessage } from "@/components/form-message";
import { ProgressBar } from "@/components/progress-bar";
import { VoiceMeter } from "@/components/voice-meter";
import { streamEmbedUrl } from "@/lib/stream";
import { NATIONALITIES } from "@/lib/nationalities";
import { RESTRICTIONS } from "@/lib/restrictions";
import type { Talent, TalentVideo } from "@/lib/types";

function postFile(url: string, file: File, onProgress: (ratio: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("rejected")));
    xhr.onerror = () => reject(new Error("network"));
    const body = new FormData();
    body.append("file", file);
    xhr.send(body);
  });
}

async function uploadToCloudflare(
  file: File,
  kind: "photo" | "video" | "voice",
  talentId: string,
  onProgress: (ratio: number) => void,
) {
  const prep = await fetch("/api/media/direct", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, talentId }),
  });
  const data = (await prep.json()) as { uploadURL?: string; id?: string; error?: string };
  if (!prep.ok || !data.uploadURL || !data.id) return { error: data.error || "Yükleme hazırlanamadı." };

  try {
    await postFile(data.uploadURL, file, onProgress);
  } catch {
    return { error: "Cloudflare dosyayı almadı." };
  }
  return { id: data.id };
}

async function waitUntilReady(
  uid: string,
  kind: "video" | "voice",
  onProgress: (percent: number) => void,
  onPhase: (phase: "process" | "pack") => void,
) {
  const started = Date.now();
  while (Date.now() - started < 600000) {
    const res = await fetch(`/api/media/stream/${uid}`, { cache: "no-store" });
    if (res.ok) {
      const body = (await res.json()) as { ready?: boolean; percent?: number; downloadReady?: boolean; downloadPercent?: number };
      const encoding = Math.max(0, Math.min(100, Number(body.percent) || 0));
      const download = Math.max(0, Math.min(100, Number(body.downloadPercent) || 0));
      const packing = kind === "voice" && Boolean(body.ready) && !body.downloadReady;
      const open = kind === "voice" ? Boolean(body.downloadReady) : Boolean(body.ready);
      onPhase(packing ? "pack" : "process");
      onProgress(packing ? download : encoding);
      if (open) return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}

export function ContractForm({ talent }: { talent: Talent }) {
  const [state, action, pending] = useActionState(saveTalentContract, undefined);

  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Islak imza & durum</h2>
      <input type="hidden" name="talent_id" value={talent.id} />
      <div>
        <label className="label">Durum</label>
        <select name="status" defaultValue={talent.status} className="input">
          <option value="pending">Bekliyor</option>
          <option value="active">Aktif</option>
          <option value="passive">Pasif</option>
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Islak imza tarihi</label>
          <input type="date" name="contract_signed_at" defaultValue={talent.contract_signed_at?.slice(0, 10) ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Arşiv / dosya no</label>
          <input name="contract_ref" defaultValue={talent.contract_ref ?? ""} className="input" placeholder="A-1000" />
        </div>
      </div>
      <div>
        <label className="label">Uyruk</label>
        <select name="nationality" defaultValue={talent.nationality ?? "Türkiye"} className="input">
          {NATIONALITIES.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Görünüm etiketleri (virgülle)</label>
        <input name="appearance_tags" defaultValue={talent.appearance_tags.join(", ")} className="input" placeholder="Kumral, Sakallı, Atletik" />
      </div>
      <div>
        <label className="label">Kullanım yasakları</label>
        <p className="mb-2 text-xs leading-relaxed text-black/45">İlk listeyi sen belirlersin. Oyuncu isterse kendi panelinden sonra değiştirebilir.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {RESTRICTIONS.map((item) => (
            <label key={item.code} className="flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2 text-sm">
              <input type="checkbox" name="restrictions" value={item.code} defaultChecked={talent.restrictions.includes(item.code)} className="accent-red-600" />
              {item.label}
            </label>
          ))}
        </div>
      </div>
      <div>
        <label className="label">Yasak notu</label>
        <textarea name="restrictions_note" defaultValue={talent.restrictions_note ?? ""} rows={2} className="input" placeholder="Örn. Rakip ajansların kampanyalarında kullanılamaz." />
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}

export function PhotoUploader({ talentId }: { talentId: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [price, setPrice] = useState("2000");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState("Yükleniyor");
  const [previews, setPreviews] = useState<{ name: string; url: string }[]>([]);
  const [msg, setMsg] = useState<{ error?: string; message?: string }>();
  const previewsRef = useRef(previews);
  previewsRef.current = previews;

  useEffect(() => () => {
    previewsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
  }, []);

  function choosePhotos(list: FileList | null) {
    const files = Array.from(list ?? []);
    previewsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    const next = files.map((file) => ({ name: file.name, url: URL.createObjectURL(file) }));
    previewsRef.current = next;
    setPreviews(next);
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const files = Array.from(fileRef.current?.files ?? []);
    if (!files.length) return setMsg({ error: "Fotoğraf seçin." });
    if (!(Number(price) > 0)) return setMsg({ error: "Geçerli bir taban fiyat girin." });

    setBusy(true);
    setProgress(0);
    setProgressLabel("Yükleniyor");
    setMsg(undefined);
    let savedCount = 0;
    let failed: string | undefined;
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      const res = await uploadToCloudflare(file, "photo", talentId, (ratio) => {
        setProgress(((index + ratio) / files.length) * 100);
      });
      if ("error" in res) {
        failed = `${file.name}: ${res.error}`;
        break;
      }
      const saved = await addPhoto({ talentId, imageId: res.id, price: Number(price), title });
      if (saved.error) {
        failed = saved.error;
        break;
      }
      savedCount += 1;
    }
    let note = "";
    if (savedCount) {
      setProgressLabel("Kolaj hazırlanıyor");
      setProgress(100);
      const collage = await syncTalentCollage(talentId);
      if (collage.error) note = " Kolaj oluşturulamadı.";
      else if (collage.made) note = " Kolaj eklendi.";
    }
    setBusy(false);
    setProgress(null);
    if (failed) setMsg({ error: note ? `${failed}${note}` : failed });
    else setMsg({ message: `${savedCount} fotoğraf yüklendi.${note}` });
    if (savedCount) {
      if (fileRef.current) fileRef.current.value = "";
      previewsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
      previewsRef.current = [];
      setPreviews([]);
    }
    router.refresh();
  }

  return (
    <form onSubmit={upload} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Fotoğraflar</h2>
      <p className="text-sm text-black/55">Bir veya birden fazla çekim. Birden fazla fotoğraf varsa bunlar tek karede bir kolaj olarak da eklenir.</p>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-neon bg-neon-soft p-8 text-center text-sm text-neon-deep hover:bg-neon/15">
        <Upload className="size-6" />
        <span className="rounded-full bg-neon px-5 py-2 text-sm font-semibold text-white">Fotoğrafları seç</span>
        <span className="max-w-full truncate text-xs font-medium text-black/55">{previews.length ? `${previews.length} fotoğraf seçildi` : "Bir veya birden fazla dosya"}</span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => choosePhotos(e.target.files)}
        />
      </label>
      {previews.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {previews.map((item) => (
            <figure key={item.url} className="overflow-hidden rounded-2xl border border-black/5 bg-white">
              <img src={item.url} alt={item.name} className="aspect-[3/4] w-full object-cover" />
              <figcaption className="truncate px-2 py-1.5 text-[10px] font-medium text-black/50">{item.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Oyuncu taban fiyatı (₺ · 1 yıl)</label>
          <input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="input" />
          <p className="mt-1 text-xs text-black/45">AI figüran her fotoğrafta 2.000 TL ve 1 yıldır.</p>
        </div>
        <div>
          <label className="label">Başlık (opsiyonel)</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Portre · stüdyo ışığı" />
        </div>
      </div>
      {progress !== null && <ProgressBar label={progressLabel} percent={progress} />}
      <FormMessage state={msg} />
      <button disabled={busy} className="btn-neon">{busy ? "Yükleniyor…" : "Yükle"}</button>
    </form>
  );
}

export function VideoUploader({
  talentId,
  kind,
  items,
}: {
  talentId: string;
  kind: "video" | "voice";
  items: TalentVideo[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"upload" | "process" | "pack" | null>(null);
  const [percent, setPercent] = useState(0);
  const [name, setName] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ error?: string; message?: string }>();
  const previewRef = useRef(preview);
  previewRef.current = preview;

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function chooseMedia(file: File | undefined) {
    setName(file?.name ?? "");
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const next = file ? URL.createObjectURL(file) : null;
    previewRef.current = next;
    setPreview(next);
  }
  const title = kind === "voice" ? "Ses videosu" : "Video";

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return setMsg({ error: "Dosya seçin." });
    setBusy(true);
    setPhase("upload");
    setPercent(0);
    setMsg(undefined);
    const res = await uploadToCloudflare(file, kind, talentId, (ratio) => setPercent(ratio * 100));
    if ("error" in res) {
      setBusy(false);
      setPhase(null);
      return setMsg({ error: res.error });
    }
    const saved = await saveTalentVideo({ talentId, kind, streamUid: res.id });
    if (saved.error) {
      setBusy(false);
      setPhase(null);
      return setMsg({ error: saved.error });
    }
    setPhase("process");
    setPercent(0);
    await waitUntilReady(res.id, kind, setPercent, setPhase);
    setBusy(false);
    setPhase(null);
    setMsg({ message: "Hazır." });
    if (fileRef.current) fileRef.current.value = "";
    setName("");
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    router.refresh();
  }

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold">{title}</h2>
        <p className="mt-1 text-sm text-black/55">
          {kind === "voice"
            ? "Konuştuğu kayıtlar. Sadece ses çalar, görüntü yok. İstediğin kadar ekleyebilirsin. Her kayıt en fazla 10 dakika."
            : "Tanıtım veya çekim videoları. İstediğin kadar ekleyebilirsin. Her dosya en fazla 1 saat."}
        </p>
      </div>
      {items.map((item, index) => (
        <div key={item.id} className="space-y-2">
          <p className="text-xs font-semibold text-black/45">{title} {items.length > 1 ? index + 1 : ""}</p>
          {kind === "voice" ? <VoiceMeter uid={item.stream_uid} /> : (
            <iframe
              src={streamEmbedUrl(item.stream_uid)}
              title={`${title} ${index + 1}`}
              className="aspect-video w-full rounded-2xl border border-black/5"
              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
          <ConfirmForm
            action={deleteTalentVideo}
            fields={{ video_id: item.id }}
            message={kind === "voice" ? "Bu ses kaydı silinsin mi?" : "Bu video silinsin mi?"}
            label={kind === "voice" ? "Sesi sil" : "Videoyu sil"}
            buttonClass="text-xs font-semibold text-black/45 hover:text-red-600"
          />
        </div>
      ))}
      <form onSubmit={upload} className="space-y-3">
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-neon bg-neon-soft px-4 py-3 text-sm hover:bg-neon/15">
          <span className="shrink-0 rounded-full bg-neon px-4 py-2 text-sm font-semibold text-white">Dosya seç</span>
          <span className="min-w-0 truncate font-medium text-black/55">{name || "Dosya seçilmedi"}</span>
          <input
            ref={fileRef}
            type="file"
            accept={kind === "voice" ? "audio/*,video/*" : "video/*"}
            className="sr-only"
            onChange={(e) => chooseMedia(e.target.files?.[0])}
          />
        </label>
        {preview && kind === "video" && (
          <video src={preview} controls playsInline className="aspect-video w-full rounded-2xl bg-black" />
        )}
        {preview && kind === "voice" && (
          <audio src={preview} controls className="w-full" />
        )}
        {phase && (
          <ProgressBar
            label={phase === "upload" ? "Yükleniyor" : phase === "pack" ? "Açılıyor" : "Hazırlanıyor"}
            percent={percent}
          />
        )}
        <FormMessage state={msg} />
        <div className="flex gap-2">
          <button disabled={busy} className="btn-neon">
            {phase === "upload" ? "Yükleniyor…" : phase === "pack" ? "Açılıyor…" : phase === "process" ? "Hazırlanıyor…" : "Ekle"}
          </button>
        </div>
      </form>
    </div>
  );
}
