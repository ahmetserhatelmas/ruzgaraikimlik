import { SignupForm } from "./signup-form";

export const instant = false;

export default async function SignupPage({ searchParams }: PageProps<"/kayit">) {
  const sp = await searchParams;
  return <SignupForm initialTip={sp.tip === "firma" ? "firma" : "oyuncu"} />;
}
