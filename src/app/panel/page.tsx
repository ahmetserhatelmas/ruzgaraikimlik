import { redirect } from "next/navigation";
import { getSession, HOME_BY_ROLE } from "@/lib/auth";

export const instant = false;

export default async function PanelRedirect() {
  const { profile } = await getSession();
  redirect(profile ? HOME_BY_ROLE[profile.role] : "/giris");
}
