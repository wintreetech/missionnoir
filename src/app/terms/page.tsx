import { DocumentPage } from "@/components/document-page";
import { operator } from "@/lib/identity";

export const metadata = { title: "Terms and conditions" };
const company = `${operator.name}, a company registered in England and Wales (company number ${operator.number}), registered office ${operator.address.join(", ")}`;

const content = {
  tag: "LEGAL · TERMS OF SERVICE",
  title: "Terms and conditions",
  updated: "14 December 2026",
  intro: "These terms govern your use of Mission Noir and any purchase of Points. Please read them carefully. You must accept them before you complete a purchase.",
  sections: [
    ["Who we are", [
      `Mission Noir is operated by ${company} (“we”, “us”, “our”). We are the merchant of record for all purchases made on this website, and our name is the merchant name shown at checkout.`,
      "You can contact customer support at any time through the contact page. Our operator details are listed at the end of this page and in the website footer.",
    ]],
    ["Acceptance of these terms", [
      "These terms apply when you create an account, play a mission, or buy Points. Our Privacy Policy explains how we use personal data. At checkout, review and accept the Points Purchase Policy and Refund and Cancellation Policy before paying.",
      "If you do not agree, please do not use the service or make a purchase.",
    ]],
    ["Eligibility and accounts", [
      "- You must be at least 18 years old, or have the consent of a parent or legal guardian, to purchase Points.",
      "- You must use a payment card you are authorised to use.",
      "- You must provide an email address you control and keep your sign-in details confidential.",
      "- You are responsible for activity on your account. Tell us promptly if you suspect unauthorised use.",
    ]],
    ["What we sell", [
      "Mission Noir is an online puzzle and story game. Points are digital units usable only within Mission Noir to unlock eligible digital entertainment. Each operation shows its price in Points before you unlock it.",
      "Points cannot be withdrawn, transferred, sold, or exchanged for money, cryptocurrency, gift cards, or cash equivalents. They earn no interest. Mission Noir offers no wagering, random paid outcomes, or prizes of monetary value.",
    ]],
    ["Prices, currency and payment", [
      "- The total fiat price, transaction currency, and number of Points you receive are shown before you pay.",
      "- When checkout is available, the payment provider displays the accepted payment methods and processes payment on its hosted page.",
      "- Your card issuer may apply its own foreign-exchange rate or fees if your card is in a different currency. These are outside our control.",
      "- Mission Noir does not offer subscriptions, free trials that convert to paid plans, or recurring billing. You are charged once per purchase you confirm.",
      "- The charge will appear on your card statement under the merchant name shown at checkout.",
    ]],
    ["Delivery of digital content", [
      "There is no physical delivery. Points are added to your Mission Noir Points Account electronically as soon as your payment has been verified, normally within a few minutes. You will see the order and its status in your Points History.",
      "If Points have not appeared within 24 hours of a successful payment, contact support with your order reference and we will investigate and resolve the issue.",
    ]],
    ["Your right to cancel", [
      "Our Refund and Cancellation Policy explains how to request a refund or cancellation. Your statutory rights apply, including when digital content is faulty or never supplied.",
    ]],
    ["Payment security", [
      "Card details are entered directly on the payment provider's hosted checkout page and transmitted over encrypted (TLS) connections. Mission Noir never sees or stores your full card number or security code. We store only order references, amounts, currency, and payment status.",
      "Never send card numbers, bank credentials, or verification codes through support messages or email.",
    ]],
    ["Acceptable use", [
      "- Use Mission Noir only for personal, non-commercial entertainment.",
      "- Do not attempt to access other accounts, interfere with the service, or bypass security or payment controls.",
      "- Do not use fraudulent, stolen, or unauthorised payment methods. We may cancel orders and suspend accounts involved in suspected fraud, and report it where required by law.",
    ]],
    ["Availability and legal restrictions", [
      "We aim to keep Mission Noir available but may suspend it for maintenance or security. You are responsible for making sure your use of the service is lawful where you live. We do not sell to persons or countries subject to applicable sanctions, and we may decline orders where a sale would breach the law. No physical goods are exported.",
    ]],
    ["Intellectual property", [
      "All missions, stories, artwork, and software are owned by or licensed to us. Unlocking an operation gives you a personal, non-transferable licence to play it through your account while your account and the service remain available. All characters and events are fictional.",
    ]],
    ["Our liability", [
      "Nothing in these terms limits liability that cannot be limited by law, including for death or personal injury caused by negligence, fraud, or your statutory rights as a consumer. If digital content we supply is faulty, you may be entitled to a repair, replacement, or refund under the Consumer Rights Act 2015.",
      "We are not responsible for losses that were not reasonably foreseeable or for business losses.",
    ]],
    ["Changes to these terms", [
      "We may update these terms to reflect changes in the law or our service. The version in force at the time of your purchase applies to that purchase. We will post the update date at the top of this page.",
    ]],
    ["Complaints and governing law", [
      "Please contact support first so we can try to resolve any problem quickly. We aim to respond within 5 business days. If you have a concern about a charge, please contact us before raising a dispute with your card issuer.",
      "These terms are governed by the laws of England and Wales. If you are a consumer, you may bring proceedings in the courts of the part of the United Kingdom where you live, and you keep the benefit of any mandatory consumer protections of your country of residence.",
    ]],
  ],
} as const;

export default function Page() { return <DocumentPage {...content} />; }
