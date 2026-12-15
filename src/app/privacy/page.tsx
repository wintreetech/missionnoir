import { DocumentPage } from "@/components/document-page";
import { operator } from "@/lib/identity";

export const metadata = { title: "Privacy policy" };

const content = {
  tag: "LEGAL · PRIVACY NOTICE",
  title: "Privacy policy",
  updated: "14 December 2026",
  intro: "This notice explains what personal data Mission Noir collects, why we use it, who we share it with, and the rights you have under the UK GDPR and the Data Protection Act 2018.",
  sections: [
    ["Who is responsible for your data", [
      `${operator.name} (company number ${operator.number}, ${operator.address.join(", ")}) is the data controller for personal data processed through Mission Noir. Contact us about privacy through the contact page.`,
    ]],
    ["Data we collect", [
      "- Account data: email address, codename, avatar choice, password (stored only as a secure hash), and account settings.",
      "- Game data: mission progress, notes, achievements, XP, and tour preferences.",
      "- Order data: order references, package, amount, currency, payment status, and Points Account transactions.",
      "- Support data: messages you send through the contact form or live chat, any contact details you provide, and our replies.",
      "- Technical data: IP address, browser type, and a pseudonymous browser identifier for optional visit and demo analytics.",
    ]],
    ["Payment card information", [
      "Card payments are processed by our payment service provider on its hosted checkout page. We do not collect, see, or store your full card number, expiry date, or security code. We receive only the information needed to confirm your order, such as the payment status, amount, currency, and a transaction reference.",
    ]],
    ["How and why we use your data", [
      "- To provide your account and the game (performance of a contract).",
      "- To process purchases, deliver Points, handle refunds and chargebacks, and prevent fraud (contract, legal obligation, and legitimate interests).",
      "- To answer support requests and send essential service emails such as email verification and password resets (contract).",
      "- To understand how the site is used and improve it, using optional visit and demo activity counts (consent).",
      "- To meet accounting, tax, and card-scheme record-keeping obligations (legal obligation).",
      "We do not sell your personal data and we do not use it for third-party advertising.",
    ]],
    ["Cookies and local storage", [
      "- Strictly necessary cookies keep you signed in and protect forms against misuse.",
      "- Functional cookies and browser storage save guest demo and training progress, temporary notes, and whether you have seen the website tour.",
      "- Optional visit and demo analytics use a pseudonymous identifier only after you choose Allow analytics. See the Cookie Policy and Cookie settings in the footer to change your choice.",
      "You can clear cookies and site data in your browser settings at any time, although some features, such as staying signed in, will then stop working.",
    ]],
    ["Who we share data with", [
      "- Our payment service provider and the card networks and banks involved in processing your payment.",
      "- Hosting, database, and email delivery providers that process data on our behalf under written contracts.",
      "- Tawk.to provides live chat when you open it. It handles the chat messages and connection information needed to deliver the service. See tawk.to/privacy-policy/ for details.",
      "- Professional advisers, regulators, law enforcement, or courts where required by law or to protect our rights and prevent fraud.",
      "Where any provider processes data outside the UK, we rely on appropriate safeguards such as UK adequacy regulations or the International Data Transfer Agreement.",
    ]],
    ["How long we keep data", [
      "We keep account and game data while your account is open. If you ask us to delete your account, we delete or anonymise it within 30 days, except order and transaction records, which we keep for up to 6 years to meet accounting, tax, and card-scheme requirements. Support messages are kept for up to 2 years after the request is closed.",
    ]],
    ["How we protect data", [
      "All traffic to Mission Noir is encrypted with TLS. Passwords are hashed, access to production systems is restricted, and administrative actions are logged in an audit trail.",
    ]],
    ["Your rights", [
      "- Access a copy of your personal data.",
      "- Correct inaccurate data or complete incomplete data.",
      "- Ask us to delete your data or restrict how we use it.",
      "- Object to processing based on legitimate interests.",
      "- Receive your data in a portable format.",
      "To exercise any right, contact us through the contact page. We will respond within one month. You can also complain to the Information Commissioner’s Office (ico.org.uk), although we would appreciate the chance to address your concern first.",
    ]],
    ["Children", [
      "Mission Noir is not directed at children under 13 and we do not knowingly collect their data. Purchases require the account holder to be 18 or to have the consent of a parent or guardian.",
    ]],
    ["Changes to this notice", [
      "We will post any changes on this page and update the date at the top. Where a change is significant, we will tell signed-in users by email or in their headquarters.",
    ]],
  ],
} as const;

export default function Page() { return <DocumentPage {...content} />; }
