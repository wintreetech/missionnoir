import { AgentForm } from "@/components/forms";
import { PageHeading } from "@/components/public-ui";
export const metadata = { title: "Contact support" };
export default function ContactPage() {
  return <div className="wrap narrow-content page-shell"><PageHeading tag="SUPPORT" title="Contact Control" copy="Send a message about your account, a case file, or a Points order." />
    <div className="content-panel"><AgentForm kind="contact" /></div></div>;
}