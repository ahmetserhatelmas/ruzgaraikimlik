import { redirect } from "next/navigation";
import { SignupForm } from "./signup-form";

export const instant = false;

export default async function SignupPage({ searchParams }: PageProps<"/kayit">) {
  const sp = await searchParams;
  if (sp.tip !== "firma") redirect("/basvuru");
  return <SignupForm />;
}
