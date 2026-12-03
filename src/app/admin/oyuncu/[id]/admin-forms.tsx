"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { addPhoto, saveTalentContract } from "@/app/admin/actions";
import { FormMessage } from "@/components/form-message";
import { createClient } from "@/lib/supabase/client";
import type { Talent } from "@/lib/types";

export function ContractForm({ talent }: { talent: Talent }) {
  const [state, action, pending] = useActionState(saveTalentContract, undefined);

  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Islak imza & durum</h2>
      <input type="hidden" name="talent_id" value={talent.id} />
      <div>
        <label className="label">Durum</label>
        <select name="status" defaultValue={talent.status} className="input">
          <option value="pending">Bekliyor (çekim / imza)</option>
          <option value="active">Aktif — katalogda göster</option>
          <option value="passive">Pasif — gizle</option>
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Islak imza tarihi</label>
          <input type="date" name="contract_signed_at" defaultValue={talent.contract_signed_at?.slice(0, 10) ?? ""} className="input" />
        </div>
        <div>
          <label className="label">Arşiv / dosya no</label>
          <input name="contract_ref" defaultValue={talent.contract_ref ?? ""} className="input" placeholder="BJK-2026-0142" />
        </div>
      </div>
      <div>
        <label className="label">Görünüm etiketleri (virgülle)</label>
        <input name="appearance_tags" defaultValue={talent.appearance_tags.join(", ")} className="input" placeholder="Kumral, Sakallı, Atletik" />
      </div>
      <FormMessage state={state} />
      <button disabled={pending} className="btn-neon">{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}

export function PhotoUploader({ talentId }: { talentId: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [price, setPrice] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; message?: string }>();

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const files = Array.from(fileRef.current?.files ?? []);
    if (!files.length) return setMsg({ error: "Fotoğraf seçin." });
    if (!(Number(price) > 0)) return setMsg({ error: "Geçerli bir taban fiyat girin." });

    setBusy(true);
    setMsg(undefined);
    const supabase = createClient();
    for (const file of files) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${talentId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("talent-photos").upload(path, file, { contentType: file.type });
      if (error) {
        setBusy(false);
        return setMsg({ error: `${file.name}: ${error.message}` });
      }
      const res = await addPhoto({ talentId, path, price: Number(price), title });
      if (res.error) {
        setBusy(false);
        return setMsg({ error: res.error });
      }
    }
    setBusy(false);
    setMsg({ message: `${files.length} fotoğraf yüklendi.` });
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  }

  return (
    <form onSubmit={upload} className="card space-y-4">
      <h2 className="font-display text-xl font-bold">Çekim fotoğraflarını yükle</h2>
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-neon/30 bg-neon-soft/40 p-8 text-center text-sm text-neon-deep hover:border-neon">
        <Upload className="size-6" />
        <span className="font-semibold">Fotoğrafları seç (çoklu)</span>
        <input ref={fileRef} type="file" accept="image/*" multiple className="text-xs" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Oyuncu taban fiyatı (₺ · 3 ay)</label>
          <input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="input" placeholder="1500" />
          <p className="mt-1 text-xs text-black/45">AI figüran her fotoğrafta 2.000 TL ve 1 yıldır.</p>
        </div>
        <div>
          <label className="label">Başlık (opsiyonel)</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Portre · stüdyo ışığı" />
        </div>
      </div>
      <FormMessage state={msg} />
      <button disabled={busy} className="btn-neon">{busy ? "Yükleniyor…" : "Yükle"}</button>
    </form>
  );
}
