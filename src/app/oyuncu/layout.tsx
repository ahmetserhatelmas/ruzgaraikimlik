import { DashboardShell } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function TalentLayout({ children }: LayoutProps<"/oyuncu">) {
  const { profile } = await requireRole("talent");
  return (
    <DashboardShell
      name={profile.full_name}
      badge="Oyuncu"
      items={[
        { href: "/oyuncu", label: "Genel bakış", exact: true },
        { href: "/oyuncu/yasaklar", label: "Haklar & yasaklar" },
        { href: "/oyuncu/satislar", label: "Beni satın alanlar" },
        { href: "/oyuncu/profil", label: "Profil & hesap" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
