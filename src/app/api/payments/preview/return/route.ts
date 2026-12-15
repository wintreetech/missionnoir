import { localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";
import { siteUrl } from "@/server/security";

function returnToCreditStore() {
  if (!localCheckoutPreviewUrl()) return new Response(null, { status: 404 });
  return Response.redirect(new URL("/points", siteUrl()), 303);
}

export { returnToCreditStore as GET, returnToCreditStore as POST };
