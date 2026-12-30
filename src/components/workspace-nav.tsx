"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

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

/** A column beside the page on a computer, and one row to swipe on a phone. */
export function WorkspaceNav({ base }: { base: string }) {
  const pathname = usePathname();
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    // On a phone the current page can be outside the visible part of the row.
    const current = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (row.current && current) row.current.scrollLeft = current.offsetLeft - 16;
  }, [pathname]);
  return (
    <nav
      ref={row}
      aria-label="Business pages"
      className="relative -mx-4 mt-3 flex gap-1 overflow-x-auto border-b px-4 pb-2 lg:mx-0 lg:mt-4 lg:flex-col lg:border-0 lg:p-0"
    >
      {PAGES.map(([path, label]) => {
        const current = path ? pathname.startsWith(base + path) : pathname === base;
        return (
          <Link
            key={path}
            href={base + path}
            aria-current={current ? "page" : undefined}
            className="rounded-md px-3 py-2 text-sm whitespace-nowrap text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground"
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
