"use client";

import { setTalentStatus } from "@/app/admin/actions";

const STYLE: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  active: "border-green-200 bg-green-50 text-green-800",
  passive: "border-black/10 bg-white text-black/55",
};

export function StatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <form action={setTalentStatus}>
      <input type="hidden" name="talent_id" value={id} />
      <select
        key={status}
        name="status"
        defaultValue={status}
        aria-label="Oyuncu durumu"
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className={`rounded-full border px-3 py-1 text-xs font-semibold outline-none ${STYLE[status] ?? STYLE.pending}`}
      >
        <option value="pending">Bekliyor</option>
        <option value="active">Aktif</option>
        <option value="passive">Pasif</option>
      </select>
    </form>
  );
}
