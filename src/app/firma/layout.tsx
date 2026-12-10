import { DashboardShell } from "@/components/dashboard-shell";
import { companyIsApproved, requireRole } from "@/lib/auth";
import { formatTL } from "@/lib/format";
import { loadCart } from "@/lib/figuran-pool";
import { FIGURAN_PICKED_PRICE, FIGURAN_PRICE } from "@/lib/pricing";
import type { Company } from "@/lib/types";
import { CartDock } from "./cart-dock";

export const instant = false;

export default async function CompanyLayout({ children }: LayoutProps<"/firma">) {
  const { supabase, user, profile } = await requireRole("company");
  const [{ data: company }, approved, cart] = await Promise.all([
    supabase.from("companies").select("company_name").eq("id", user.id).maybeSingle<Pick<Company, "company_name">>(),
    companyIsApproved(supabase, user.id, profile.role),
    loadCart(user.id),
  ]);
  const ready = cart.picked.filter((line) => line.available && line.photoId);
  const people = (cart.blind?.count ?? 0) + ready.length;
  const total = (cart.blind?.count ?? 0) * FIGURAN_PRICE + ready.length * FIGURAN_PICKED_PRICE;
  const lineCount = (cart.blind ? 1 : 0) + cart.picked.length;
  const dockLines = [
    ...(cart.blind
      ? [{
          id: cart.blind.lineId,
          label: cart.blind.count > 0 ? `Rastgele · ${cart.blind.count} kişi` : "Rastgele · uyan yok",
          price: formatTL(cart.blind.count * FIGURAN_PRICE),
        }]
      : []),
    ...cart.picked.map((line) => ({
      id: line.lineId,
      label: line.available && line.photoId ? line.name : `${line.name} · satışta değil`,
      price: line.available && line.photoId ? formatTL(FIGURAN_PICKED_PRICE) : "—",
    })),
  ];

  return (
    <DashboardShell
      name={company?.company_name || profile.full_name}
      badge={profile.role === "admin" ? "Admin" : approved ? "Firma" : "Onay bekliyor"}
      items={[
        { href: "/firma", label: "Cast kataloğu", exact: true },
        { href: "/firma/toplu", label: "Toplu figüran" },
        { href: "/firma/sepet", label: lineCount ? `Sepet (${lineCount})` : "Sepet" },
        { href: "/firma/satin-alimlar", label: "Satın alınanlar" },
        { href: "/firma/profil", label: "Firma bilgileri" },
        ...(profile.role === "admin" ? [{ href: "/admin", label: "Admin paneline dön" }] : []),
      ]}
    >
      {children}
      <CartDock people={people} total={formatTL(total)} lines={dockLines} />
    </DashboardShell>
  );
}
