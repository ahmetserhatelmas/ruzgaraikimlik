export function ProgressBar({ label, percent }: { label: string; percent: number }) {
  const value = Math.max(0, Math.min(100, percent));
  const known = value > 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-black/55">
        <span>{label}</span>
        <span>{known ? `%${Math.round(value)}` : "…"}</span>
      </div>
      <div
        className="relative h-2 overflow-hidden rounded-full bg-black/10"
        role="progressbar"
        aria-valuenow={known ? Math.round(value) : undefined}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {known ? (
          <div className="h-full rounded-full bg-neon transition-[width] duration-300" style={{ width: `${value}%` }} />
        ) : (
          <div className="absolute inset-y-0 w-1/2 animate-progress-slide rounded-full bg-neon" />
        )}
      </div>
    </div>
  );
}
