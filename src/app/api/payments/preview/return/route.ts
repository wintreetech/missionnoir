import { localCheckoutPreviewUrl } from "@/lib/payments/transactworld/config";
import { siteUrl } from "@/server/security";

function returnToPointsStore() {
  if (!localCheckoutPreviewUrl()) return new Response(null, { status: 404 });
  return Response.redirect(new URL("/points", siteUrl()), 303);
}

export { returnToPointsStore as GET, returnToPointsStore as POST };
