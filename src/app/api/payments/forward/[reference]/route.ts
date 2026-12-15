import { paymentCallback } from "@/server/payment-http";
export async function POST(request: Request, { params }: { params: Promise<{ reference: string }> }) {
  return paymentCallback("notification", request, (await params).reference);
}
