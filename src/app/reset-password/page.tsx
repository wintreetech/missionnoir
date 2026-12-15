import { AccountPage } from "@/components/account-page";
export const metadata = { title: "Reset Password" };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return <AccountPage kind="reset-password" token={typeof token === "string" && /^[a-f0-9]{64}$/.test(token) ? token : undefined} />;
}