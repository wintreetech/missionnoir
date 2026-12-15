import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, CircleAlert, Clock3 } from "lucide-react";
import { ActionButton } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
import { buttonVariants } from "@/components/ui/button";
import { money } from "@/lib/catalog";
import { pointsOrderLabel } from "@/lib/points";
import { merchantReference } from "@/lib/payments/transactworld/protocol";
import { pageAgent } from "@/server/authorization";
import { PaymentOrder } from "@/server/models";

export const metadata = { title: "Payment status" };
export default async function PaymentPage({ params, searchParams }: { params: Promise<{ orderId: string }>; searchParams: Promise<{ view?: string }> }) {
  const user = await pageAgent();
  const reference = merchantReference.safeParse((await params).orderId);
  if (!reference.success) notFound();
  const order = await PaymentOrder.findOne({ reference: reference.data, userId: user._id }).lean();
  if (!order) notFound();
  const exited = order.status === "pending" && (await searchParams).view === "cancelled";
  const title = order.status === "paid" ? "Payment verified"
    : order.status === "failed" ? "Payment failed"
    : exited ? "Checkout exited"
    : order.status === "pending" ? "Payment pending"
    : order.status === "disputed" ? "Payment disputed"
    : order.status === "refunded" ? "Payment refunded" : "Payment partially refunded";
  const copy = order.status === "paid" ? `${order.credits} Points were added to your Points Account.`
    : order.status === "failed" ? "The payment gateway reported that this payment failed. This order added no Points."
    : exited ? "Closing checkout does not change the provider result. Check your order status before attempting a new purchase."
    : order.status === "pending" ? "Mission Noir is waiting for independent confirmation from the payment gateway."
    : "The Points History shows any Points adjustments applied to this verified order.";
  const Icon = order.status === "paid" ? CheckCircle2 : order.status === "pending" ? Clock3 : CircleAlert;
  return <div className="stack"><PageHeading tag="HOSTED CHECKOUT" title={title} copy={copy} />
    <div className="content-panel stack">
      <h3><Icon className="accent inline mr-2" size={23} /> {pointsOrderLabel(order.packageName)} · {money(order.amountMinor, order.currency)} {order.currency}</h3>
      <p className="monospaced small">{order.reference}</p>
      <div className="actions-row">
        <Link href="/hq/wallet" className={buttonVariants({ variant: "outline" })}>Return to Points Account</Link>
        {order.paymentId && <ActionButton label="Check payment status" endpoint={`/api/payments/status/${order.reference}`} payload={{}} />}
        {order.status === "pending" && !exited && <Link href={`?view=cancelled`} className={buttonVariants({ variant: "ghost" })}>I closed checkout</Link>}
      </div>
    </div>
  </div>;
}
