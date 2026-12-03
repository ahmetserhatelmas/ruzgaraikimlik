import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage({ searchParams }: PageProps<"/giris">) {
  const sp = await searchParams;
  const tab = sp.tip === "firma" ? "firma" : "oyuncu";
  const next = typeof sp.next === "string" ? sp.next : "";
  return <LoginForm initialTab={tab} next={next} />;
}
