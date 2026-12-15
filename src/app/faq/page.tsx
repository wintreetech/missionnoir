import Link from "next/link";
import { FaqList, PageHeading } from "@/components/public-ui";
export const metadata = { title: "FAQ" };
export default function FaqPage() {
  return <div className="wrap narrow-content page-shell"><PageHeading title="Field questions" tag="FAQ" /><FaqList />
    <Link href="/contact" className="text-link">Contact support</Link></div>;
}