import { formatDateTime } from "@/lib/format";

export function LoginSecret({
  initialPassword,
  changedAt,
}: {
  initialPassword: string | null;
  changedAt: string | null;
}) {
  if (changedAt) {
    return <span className="text-black/70">Değiştirildi · {formatDateTime(changedAt)}</span>;
  }
  if (initialPassword) return <span className="font-mono text-sm">{initialPassword}</span>;
  return <span className="text-black/30">—</span>;
}
