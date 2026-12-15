import { requireAgent } from "@/server/authorization";
import { failure } from "@/server/errors";
import { orderForOwner, reconcilePayment } from "@/server/payments";
import { checkOrigin, limit } from "@/server/security";

const format = (order: Awaited<ReturnType<typeof orderForOwner>>) => ({
  reference: order.reference, status: order.status, amountMinor: order.amountMinor, currency: order.currency,
  credits: order.credits, credited: Boolean(order.creditedAt), reversedCredits: order.reversedCredits,
});

export async function GET(_: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireAgent();
    return Response.json(format(await orderForOwner(user._id, (await params).orderId)), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  try {
    checkOrigin(request.headers);
    const user = await requireAgent();
    await limit("reconcile", String(user._id), 12, 300);
    const order = await orderForOwner(user._id, (await params).orderId);
    return Response.json(format(await reconcilePayment(order)), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}
