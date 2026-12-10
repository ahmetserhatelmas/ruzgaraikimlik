import { DashboardShell } from "@/components/dashboard-shell";
import { companyIsApproved, requireRole } from "@/lib/auth";
import type { Company } from "@/lib/types";

export const instant = false;

export default async function CompanyLayout({ children }: LayoutProps<"/firma">) {
  const { supabase, user, profile } = await requireRole("company");
  const [{ data: company }, approved] = await Promise.all([
    supabase.from("companies").select("company_name").eq("id", user.id).maybeSingle<Pick<Company, "company_name">>(),
    companyIsApproved(supabase, user.id, profile.role),
  ]);

  return (
    <DashboardShell
      name={company?.company_name || profile.full_name}
      badge={profile.role === "admin" ? "Admin" : approved ? "Firma" : "Onay bekliyor"}
      items={[
        { href: "/firma", label: "Cast kataloğu", exact: true },
        { href: "/firma/satin-alimlar", label: "Satın alınanlar" },
        { href: "/firma/profil", label: "Firma bilgileri" },
        ...(profile.role === "admin" ? [{ href: "/admin", label: "Admin paneline dön" }] : []),
      ]}
    >
      {children}
    </DashboardShell>
  );
}
