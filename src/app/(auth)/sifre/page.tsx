import { ResetForm } from "./reset-form";

export const instant = false;

export default async function ResetPage({ searchParams }: PageProps<"/sifre">) {
  const sp = await searchParams;
  const email = typeof sp.e === "string" ? sp.e : "";
  return <ResetForm email={email} />;
}
