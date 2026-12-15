import { paymentCallback, paymentReturn } from "@/server/payment-http";
export async function GET(_: Request, { params }: { params: Promise<{ reference: string }> }) {
  return paymentReturn((await params).reference);
}
export async function POST(request: Request, { params }: { params: Promise<{ reference: string }> }) {
  return paymentCallback("return", request, (await params).reference);
}
