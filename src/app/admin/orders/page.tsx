import { AdminPayments } from "@/components/admin-payments";
export default async function Page({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  return <AdminPayments ledger={false} selection={(await searchParams).order} />;
}