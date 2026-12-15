import { DocumentPage } from "@/components/document-page";

export const metadata = { title: "Refund and Cancellation Policy" };

const content = {
  tag: "LEGAL · REFUNDS & CANCELLATION",
  title: "Refund and Cancellation Policy",
  updated: "14 December 2026",
  intro: "This policy explains when you can cancel a Points purchase, how refunds are handled, and what to do if something goes wrong with a payment.",
  sections: [
    ["Summary", [
      "- You can request cancellation of an unused purchase within 14 days of buying it.",
      "- Your statutory rights apply to used Points and digital content, including faulty or undelivered content.",
      "- Approved refunds normally go to the original payment method in the original currency.",
    ]],
    ["Cancelling a purchase of unused Points", [
      "You may cancel any Points purchase within 14 days of the purchase date and receive a full refund, as long as none of the Points from that purchase have been used. Send us a request through the contact page with your order reference.",
    ]],
    ["Points that have been used", [
      "If you used some of the Points, contact support so we can review the purchase and any cancellation rights that apply. If the digital content is faulty, unavailable, or differs from its description, you may have a right to a remedy or refund.",
    ]],
    ["How refunds are paid", [
      "We normally send an approved refund to the original payment method in the original currency. Your payment provider can advise on the refund destination if that method has changed.",
      "When the payment provider verifies a refund, we remove the corresponding Points up to the available balance and record the adjustment in Points History. If there are too few Points available, we record the difference for manual review. This does not delay a refund you are legally owed.",
    ]],
    ["Failed or pending payments", [
      "A pending order is waiting for confirmation from the payment provider. A failed or declined order adds no Points. Check Points History and contact your card issuer if a pending authorisation or a charge remains on your statement.",
    ]],
    ["Duplicate or unrecognised charges", [
      "If you were charged twice for the same purchase, or do not recognise a charge, contact us with the order references, transaction dates, and amounts. A confirmed duplicate charge is refunded in full.",
    ]],
    ["Disputes and chargebacks", [
      "You can contact support or your card issuer about a disputed payment. We record verified chargebacks and any Points adjustments against the order.",
    ]],
    ["How to request a refund", [
      "Use the contact page and include your account email, the order reference shown in your Points History, and the reason for the request. Never include full card numbers, bank credentials, or verification codes. We aim to reply within 5 business days.",
    ]],
  ],
} as const;

export default function Page() { return <DocumentPage {...content} />; }
