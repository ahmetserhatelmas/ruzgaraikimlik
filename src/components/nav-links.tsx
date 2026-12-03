"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; exact?: boolean };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path === it.href || path.startsWith(it.href + "/");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
              active ? "bg-neon text-white neon-glow" : "text-black/60 hover:bg-neon-soft hover:text-neon-deep"
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
