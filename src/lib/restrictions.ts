export const RESTRICTIONS = [
  { code: "siyasi", label: "Siyasi içerik ve propaganda" },
  { code: "cinsel", label: "Cinsel / müstehcen içerik" },
  { code: "alkol", label: "Alkol reklamları" },
  { code: "tutun", label: "Tütün ve sigara ürünleri" },
  { code: "kumar", label: "Kumar ve bahis" },
  { code: "dini", label: "Dini içerik" },
  { code: "siddet", label: "Aşırı şiddet / korku" },
  { code: "kotu_karakter", label: "Suçlu / kötü karakter rolü" },
  { code: "saglik", label: "İlaç ve sağlık ürünleri" },
  { code: "finans", label: "Kripto ve riskli finansal ürünler" },
  { code: "haber", label: "Haber / belgesel (gerçekmiş gibi)" },
  { code: "ses", label: "Ses klonlama / konuşturma" },
] as const;

export function restrictionLabel(code: string) {
  return RESTRICTIONS.find((r) => r.code === code)?.label ?? code;
}
