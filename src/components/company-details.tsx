import { operator } from "@/lib/identity";

export function CompanyDetails({ title = "Operator information", supportEmail }: { title?: string; supportEmail?: string }) {
  return <section className="company-details">
    <h2>{title}</h2>
    <p>Operated by <strong>{operator.name}</strong></p>
    <p>Company Number <strong>{operator.number}</strong></p>
    <address aria-label="Registered address">
      <span>Registered Address</span>
      {operator.address.map(line => <span key={line}>{line}</span>)}
    </address>
    {supportEmail && <p><a href={`mailto:${supportEmail}`}>{supportEmail}</a></p>}
  </section>;
}
