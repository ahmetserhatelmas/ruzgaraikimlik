"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { countLiveFilters } from "@/app/firma/cart-actions";
import { filterChips, filtersFromForm, type FiguranFilters } from "@/lib/figuran-filters";
import { PermissionFilter } from "../permission-filter";
import { BulkAddForm } from "./add-form";

export function LiveBulk({
  initial,
  initialCount,
  nationalities,
  restrictions,
}: {
  initial: FiguranFilters;
  initialCount: number;
  nationalities: string[];
  restrictions: { code: string; label: string }[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const request = useRef(0);
  const timer = useRef<number | null>(null);
  const [filters, setFilters] = useState(initial);
  const [available, setAvailable] = useState(initialCount);
  const [counting, setCounting] = useState(false);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function refresh() {
    const form = formRef.current;
    if (!form) return;
    setFilters(filtersFromForm(new FormData(form)));
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const id = ++request.current;
      const data = new FormData(form);
      setCounting(true);
      countLiveFilters(data).then((count) => {
        if (request.current !== id) return;
        setAvailable(count);
        setCounting(false);
      }).catch(() => {
        if (request.current !== id) return;
        setCounting(false);
      });
    }, 250);
  }

  const chips = filterChips(filters);

  return (
    <>
      <form ref={formRef} onSubmit={(event) => event.preventDefault()} onInput={refresh} onChange={refresh} className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <select name="cinsiyet" defaultValue={initial.gender} className="input">
          <option value="">Cinsiyet</option>
          <option value="kadin">Kadın</option>
          <option value="erkek">Erkek</option>
          <option value="diger">Diğer</option>
        </select>
        <select name="uyruk" defaultValue={initial.nationality} className="input">
          <option value="">Uyruk · Hepsi</option>
          {nationalities.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <input name="yas_min" type="number" defaultValue={initial.ageMin ?? ""} placeholder="Yaş min" className="input" />
        <input name="yas_max" type="number" defaultValue={initial.ageMax ?? ""} placeholder="Yaş max" className="input" />
        <PermissionFilter options={restrictions} selected={filters.allowed} submitOnReset={false} />
        <div className="flex items-center rounded-xl bg-neon-soft px-4 py-2">
          <div>
            <div className="text-[10px] font-semibold tracking-wide text-black/40 uppercase">Uyan kişi</div>
            <div className="font-display text-2xl font-bold text-neon">{counting ? "…" : available}</div>
          </div>
        </div>
      </form>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <BulkAddForm available={available} counting={counting}>
          <input type="hidden" name="cinsiyet" value={filters.gender} />
          <input type="hidden" name="uyruk" value={filters.nationality} />
          <input type="hidden" name="yas_min" value={filters.ageMin ?? ""} />
          <input type="hidden" name="yas_max" value={filters.ageMax ?? ""} />
          {filters.allowed.map((code) => (
            <input key={code} type="hidden" name="serbest" value={code} />
          ))}
        </BulkAddForm>
        <aside className="card h-fit space-y-4">
          <div>
            <div className="text-xs font-semibold tracking-wide text-black/40 uppercase">Uygulanan kriter</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <span key={chip} className="chip">{chip}</span>
              ))}
            </div>
          </div>
          <p className="text-sm leading-relaxed text-black/60">
            Sayı filtre değiştikçe güncellenir. Sepette kişi sayısı ve tutar görünür. İsim ve fotoğraf, satın alma tamamlanınca açılır. Daha önce satın aldığınız kişiler de bu sayıya girer; denk gelirse yine seçilir. Sepette seçerek bekleyenler girmez. Ödeme tek tutardır; her oyuncunun sözleşmesi ayrı oluşur.
          </p>
          <p className="text-sm text-black/60">
            Profili görerek seçmek kişi başı daha yüksektir.{" "}
            <Link href="/firma" className="font-semibold text-neon">Katalogdan seç</Link>
          </p>
        </aside>
      </div>
    </>
  );
}
