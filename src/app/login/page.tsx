import { redirect } from "next/navigation";
import { currentAgent } from "@/auth";
import { AccountPage } from "@/components/account-page";

export const metadata = { title: "Agent sign-in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const destination = typeof next === "string" && /^\/(?:hq|admin|operations)(?:\/[a-z0-9-]+)*$/.test(next)
    ? next : "/hq";
  if (await currentAgent()) redirect(destination);
  return <AccountPage kind="login" next={destination} />;
}
