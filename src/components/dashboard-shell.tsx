import { LogOut } from "lucide-react";
import { Logo } from "./logo";
import { NavLinks, type NavItem } from "./nav-links";
import { signOut } from "@/app/(auth)/actions";

export function DashboardShell({
  items,
  name,
  badge,
  children,
}: {
  items: NavItem[];
  name: string;
  badge: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#faf9fc] lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 z-40 flex flex-col gap-6 border-b border-black/5 bg-white/90 p-5 backdrop-blur lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between">
          <Logo href={items[0]?.href ?? "/"} />
          <form action={signOut} className="lg:hidden">
            <button className="btn-ghost px-3 py-2" aria-label="Çıkış yap"><LogOut className="size-4" /></button>
          </form>
        </div>
        <NavLinks items={items} />
        <div className="mt-auto hidden rounded-2xl border border-black/5 bg-[#faf7ff] p-4 lg:block">
          <span className="chip border-neon/30 bg-white text-neon-deep">{badge}</span>
          <div className="mt-2 truncate font-semibold">{name || "—"}</div>
          <form action={signOut} className="mt-3">
            <button className="flex items-center gap-2 text-sm text-black/50 hover:text-red-600">
              <LogOut className="size-4" /> Çıkış yap
            </button>
          </form>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-6xl p-5 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {desc && <p className="mt-1.5 text-black/50">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`card ${accent ? "border-transparent bg-ink text-white" : ""}`}>
      <div className={`text-xs font-semibold uppercase tracking-wide ${accent ? "text-white/50" : "text-black/40"}`}>{label}</div>
      <div className={`mt-2 font-display text-3xl font-bold ${accent ? "text-neon" : ""}`}>{value}</div>
    </div>
  );
}
