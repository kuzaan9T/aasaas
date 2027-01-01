"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Pages that belong together, for example Tasks and Risks. Each one keeps its own address. Shown only on one of these pages. */
export function Tabs({ label, items }: { label: string; items: [href: string, label: string][] }) {
  const pathname = usePathname();
  if (!items.some(([href]) => href === pathname)) return null;
  return (
    <nav aria-label={label} className="mb-8 flex flex-wrap gap-x-6 border-b">
      {items.map(([href, text]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className="-mb-px flex min-h-11 items-center border-b-2 border-transparent text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-brand aria-[current=page]:text-foreground">{text}</Link>
      ))}
    </nav>
  );
}
