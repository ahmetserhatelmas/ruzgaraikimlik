import Link from "next/link";

// Koyu zeminde yazı logonun mor harfleri kaybolur; logo beyaz bir kart üstünde durur.
export function Logo({ href = "/", onDark = false }: { href?: string; onDark?: boolean }) {
  return (
    <Link
      href={href}
      className={`group flex w-fit items-center gap-2.5 ${onDark ? "rounded-2xl bg-white px-3 py-2" : ""}`}
      aria-label="AI Cast — Powered by Rüzgar"
    >
      <img src="/brand/ai-cast-simge.png" alt="" className="h-10 w-auto transition group-hover:scale-105" />
      <img src="/brand/ai-cast-yazi.png" alt="AI Cast — Powered by Rüzgar" className="h-8 w-auto" />
    </Link>
  );
}
