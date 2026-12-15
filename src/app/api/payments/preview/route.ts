import { requireAgent } from "@/server/authorization";
import { assert, failure } from "@/server/errors";
import { checkoutInput } from "@/server/payments";
import { checkOrigin, limit, readJson } from "@/server/security";
import { localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";
import { hostedPreviewForm } from "@/lib/payments/transactworld/protocol";

const previewInput = checkoutInput.pick({ amountMinor: true, currency: true });

export async function POST(request: Request) {
  try {
    assert(localCheckoutPreviewUrl(), 404, "Local checkout preview is unavailable.");
    checkOrigin(request.headers);
    const user = await requireAgent();
    assert(user.emailVerified, 403, "Verify your email to open checkout.");
    await limit("checkout-preview", String(user._id), 15, 300);
    const input = previewInput.parse(await readJson(request));
    return Response.json(hostedPreviewForm(input), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return failure(error);
  }
}
