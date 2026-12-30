"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  ["", "Overview"],
  ["/plan", "Plan"],
  ["/boardroom", "Boardroom"],
  ["/finances", "Finances"],
  ["/updates", "New information"],
  ["/tasks", "Tasks"],
  ["/risks", "Risks"],
  ["/history", "History"],
  ["/profile", "Business profile"],
] as const;

export function WorkspaceNav({ base }: { base: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Business pages" className="mt-4 mb-8 flex flex-wrap gap-x-6 gap-y-2 border-b">
      {PAGES.map(([path, label]) => {
        const current = path ? pathname.startsWith(base + path) : pathname === base;
        return (
          <Link
            key={path}
            href={base + path}
            aria-current={current ? "page" : undefined}
            className="border-b-2 border-transparent pb-2 text-sm whitespace-nowrap text-muted-foreground aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
