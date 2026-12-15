import { requireAgent } from "@/server/authorization";
import { assert, failure } from "@/server/errors";
import { checkoutInput, createOrder } from "@/server/payments";
import { checkOrigin, limit, readJson, trustedIp } from "@/server/security";

export async function POST(request: Request) {
  try {
    checkOrigin(request.headers);
    const user = await requireAgent();
    assert(user.emailVerified, 403, "Verify your email before purchasing Points.");
    await limit("checkout", String(user._id), 15, 300);
    const ip = trustedIp(request.headers);
    assert(ip && (process.env.TW_ENVIRONMENT !== "live" || process.env.TRUSTED_CLIENT_IP_HEADER), 503, "Shopper IP forwarding is unavailable.");
    return Response.json(await createOrder(user._id, checkoutInput.parse(await readJson(request)), ip));
  } catch (error) {
    return failure(error);
  }
}
