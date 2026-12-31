"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Grouped by what the founder is doing: planning, working, looking back.
const BUSINESS = [
  [["", "Overview"]],
  [["/plan", "Plan"], ["/boardroom", "Boardroom"], ["/conversations", "Conversations"], ["/finances", "Finances"], ["/simulator", "Simulator"]],
  [["/tasks", "Tasks"], ["/risks", "Risks"], ["/updates", "Updates"]],
  [["/history", "History"], ["/profile", "Business profile"]],
] as const;

const ACCOUNT = [
  [["", "My profile"], ["/preferences", "Founder preferences"]],
  [["/library", "My library"]],
  [["/team", "My AI team"], ["/memory", "AI memory"]],
  [["/notifications", "Notifications"], ["/usage", "Usage"]],
  [["/appearance", "Appearance"], ["/security", "Security & privacy"]],
  [["/help", "Help & support"]],
] as const;

/** A column beside the page on a computer. On a phone, one button that stays at the top and lists every section. */
export function SectionNav({ base, area }: { base: string; area: "business" | "account" }) {
  const groups = area === "business" ? BUSINESS : ACCOUNT;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const isCurrent = (path: string) => (path ? pathname.startsWith(base + path) : pathname === base);
  const current = groups.flat().find(([path]) => isCurrent(path))?.[1];

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => !nav.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <nav ref={nav} aria-label={area === "business" ? "Business pages" : "Account pages"} className="sticky top-0 z-20 -mx-4 mb-8 border-y bg-background sm:-mx-6 lg:static lg:mx-0 lg:mt-5 lg:mb-0 lg:border-0">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="section-pages"
        onClick={() => setOpen(!open)}
        className="flex h-13 w-full cursor-pointer items-center justify-between px-4 sm:px-6 lg:hidden"
      >
        <span className="font-semibold">{current}</span>
        <span className="flex items-center gap-2 text-sm font-medium text-primary">
          All sections
          <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 fill-none stroke-current stroke-2 ${open ? "rotate-180" : ""}`} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 6l5 5 5-5" />
          </svg>
        </span>
      </button>
      <div
        id="section-pages"
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-background px-4 pt-1 pb-5 shadow-lg sm:px-6 lg:static lg:block lg:max-h-none lg:space-y-5 lg:overflow-visible lg:border-0 lg:p-0 lg:shadow-none`}
      >
        {groups.map((pages, i) => (
          <ul key={i} className="grid gap-1 border-t py-2 first:border-0 lg:border-0 lg:py-0">
            {pages.map(([path, label]) => (
              <li key={path}>
                <Link
                  href={base + path}
                  aria-current={isCurrent(path) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2.5 hover:bg-accent aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground lg:py-2 lg:text-[0.9375rem]"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </nav>
  );
}
