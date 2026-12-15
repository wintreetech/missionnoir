import { AdminPayments } from "@/components/admin-payments";
export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  return <AdminPayments ledger selection={(await searchParams).order} />;
}