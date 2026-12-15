import { AccountPage } from "@/components/account-page";
export const metadata = { title: "Verify Email" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return <AccountPage kind="verify-email" token={typeof token === "string" && /^[a-f0-9]{64}$/.test(token) ? token : undefined} />;
}