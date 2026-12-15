import Link from "next/link";
import { DocumentPage } from "@/components/document-page";
import { pointsPurchasePolicyVersion } from "@/lib/points";

export const metadata = { title: "Points Purchase Policy" };

const sections = [
  ["Using Points", [
    "Points are digital units usable only within Mission Noir. Use Points to unlock eligible Mission Noir digital experiences at the price shown before you unlock them.",
    "Points cannot be withdrawn, transferred, sold, used outside Mission Noir, or exchanged for fiat currency, cryptocurrency, gift cards, or cash equivalents. Points earn no interest and carry no investment rights.",
  ]],
  ["Payment and delivery", [
    "The Points Store shows the amount and currency you pay and the exact number of Points you receive. You pay on the provider’s hosted checkout page. Verified payments add Points to your account and appear in Points History.",
  ]],
  ["Unused Points and account access", [
    "Unused Points remain in your account and have no automatic expiry. If you are closing your account or your access is suspended, contact support with the order references so we can review your unused Points, your account access, and any applicable refund rights.",
  ]],
  ["Refunds and disputes", [
    "The restrictions on using Points as money do not limit your rights to a refund or cancellation. For help with a charge, unrecognised order, or faulty operation, see the Refund and Cancellation Policy or use the contact form. You can also contact your card issuer.",
  ]],
] as const;

export default function PointsPolicyPage() {
  return <>
    <DocumentPage tag="LEGAL · POINTS" title="Points Purchase Policy"
      intro="What you buy, how you use Points, and how to get help with a purchase."
      updated="14 December 2026" sections={sections} />
    <div className="wrap" data-policy-version={pointsPurchasePolicyVersion}>
      <Link className="text-link" href="/refunds">Refund and Cancellation Policy</Link>
    </div>
  </>;
}
