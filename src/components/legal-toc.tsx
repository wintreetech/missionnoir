"use client";

import { useEffect, useState } from "react";

export function LegalToc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActive(visible[0].target.id);
    }, { rootMargin: "-20% 0px -65% 0px" });
    items.forEach(item => { const node = document.getElementById(item.id); if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, [items]);
  const index = Math.max(0, items.findIndex(item => item.id === active));
  return <nav className="legal-toc" aria-label="On this page">
    <p className="eyebrow">ON THIS PAGE</p>
    <div className="legal-toc-progress" aria-hidden="true"><span style={{ transform: `scaleY(${(index + 1) / items.length})` }} /></div>
    <ol>{items.map((item, i) => <li key={item.id}><a href={`#${item.id}`} aria-current={item.id === active ? "location" : undefined}>
      <span>{String(i + 1).padStart(2, "0")}</span>{item.label}</a></li>)}</ol>
  </nav>;
}
