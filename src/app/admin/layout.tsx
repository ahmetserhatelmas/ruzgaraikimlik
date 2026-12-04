import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { profile } = await requireRole("admin");
  return (
    <DashboardShell
      name={profile.full_name}
      badge="Rüzgar Ajans · Admin"
      items={[
        { href: "/admin", label: "Oyuncular", exact: true },
        { href: "/admin/randevular", label: "Randevular" },
        { href: "/admin/firmalar", label: "Firmalar" },
        { href: "/admin/satislar", label: "Satışlar & gelir" },
        { href: "/firma", label: "Kataloğu firma gözüyle gör" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
