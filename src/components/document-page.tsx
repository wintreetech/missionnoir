import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import { CompanyDetails } from "@/components/company-details";
import { LegalToc } from "@/components/legal-toc";
import { siteSettings } from "@/server/site-settings";

type Body = string | readonly string[];
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Renders paragraphs; consecutive lines starting with "- " become a bulleted list. */
function Paragraphs({ body }: { body: Body }) {
  const lines = typeof body === "string" ? [body] : body;
  const blocks: (string | string[])[] = [];
  for (const line of lines) {
    if (line.startsWith("- ")) {
      const last = blocks.at(-1);
      if (Array.isArray(last)) last.push(line.slice(2)); else blocks.push([line.slice(2)]);
    } else blocks.push(line);
  }
  return <>{blocks.map((block, index) => Array.isArray(block)
    ? <ul key={index}>{block.map(item => <li key={item}>{item}</li>)}</ul>
    : <p key={index}>{block}</p>)}</>;
}

export async function DocumentPage({ title, tag, intro, sections, updated }: {
  title: string; tag: string; intro: string; updated?: string; sections: readonly (readonly [string, Body])[];
}) {
  const settings = await siteSettings();
  const items = sections.map(([heading]) => ({ id: slug(heading), label: heading }));
  return <div className="legal-page">
    <header className="legal-hero"><div className="wrap">
      <p className="eyebrow">{tag}</p>
      <h1>{title}</h1>
      <p className="legal-intro">{intro}</p>
      {updated && <p className="legal-updated"><CalendarClock size={15} /> Last updated {updated}</p>}
    </div></header>
    <div className="wrap legal-layout">
      {items.length > 2 && <LegalToc items={items} />}
      <article className="legal-body prose-flow">
        {sections.map(([heading, body], index) => <section key={heading} id={items[index].id} className="legal-section">
          <h2><span>{String(index + 1).padStart(2, "0")}</span>{heading}</h2>
          <Paragraphs body={body} />
        </section>)}
        <div className="content-panel legal-contact">
          <CompanyDetails supportEmail={settings.supportEmail} />
          <Link href="/contact" className="text-link">Contact Mission Noir <ArrowRight size={16} /></Link>
        </div>
      </article>
    </div>
  </div>;
}
