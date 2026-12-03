import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2 font-display text-lg font-bold tracking-tight">
      <span className="relative grid size-8 place-items-center rounded-xl bg-ink text-white transition group-hover:bg-neon">
        <span className="text-sm">R</span>
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-neon animate-pulse-glow" />
      </span>
      <span>
        rüzgar<span className="text-neon">.ai</span>
        <span className="ml-1.5 hidden text-xs font-medium text-black/40 sm:inline">kimlik</span>
      </span>
    </Link>
  );
}
