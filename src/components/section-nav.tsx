"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icon";

// Grouped by what the founder is doing: planning, working, looking back.
type Page = [path: string, label: string, icon: IconName];
const BUSINESS: Page[][] = [
  [["", "Overview", "overview"]],
  [["/plan", "Plan", "plan"], ["/boardroom", "Boardroom", "boardroom"], ["/conversations", "Conversations", "chat"], ["/finances", "Finances", "usage"], ["/simulator", "Simulator", "sliders"]],
  [["/tasks", "Tasks", "tasks"], ["/risks", "Risks", "risk"], ["/updates", "Updates", "add"]],
  [["/history", "History", "history"], ["/profile", "Business profile", "business"]],
];

const ACCOUNT: Page[][] = [
  [["", "My profile", "user"], ["/preferences", "Founder preferences", "sliders"]],
  [["/library", "My library", "library"]],
  [["/team", "My AI team", "team"], ["/memory", "AI memory", "memory"]],
  [["/notifications", "Notifications", "bell"], ["/usage", "Usage", "usage"]],
  [["/appearance", "Appearance", "appearance"], ["/security", "Security & privacy", "shield"]],
  [["/help", "Help & support", "help"]],
];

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
    <nav ref={nav} aria-label={area === "business" ? "Business pages" : "Account pages"} className="sticky top-0 z-20 -mx-4 mb-8 border-y bg-background sm:-mx-6 lg:static lg:mx-0 lg:mt-3 lg:mb-0 lg:border-0 lg:bg-transparent">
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
        className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-background px-4 pt-1 pb-5 shadow-lg sm:px-6 lg:static lg:block lg:max-h-none lg:space-y-2 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
      >
        {groups.map((pages, i) => (
          <ul key={i} className="grid gap-1 border-t py-2 first:border-0 lg:border-0 lg:py-0">
            {pages.map(([path, label, icon]) => (
              <li key={path}>
                <Link
                  href={base + path}
                  aria-current={isCurrent(path) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-medium lg:py-2 lg:text-[0.9375rem] lg:text-white/85 lg:hover:bg-white/10 lg:aria-[current=page]:bg-white/12 lg:aria-[current=page]:text-white"
                >
                  <Icon name={icon} className="size-5 group-aria-[current=page]:text-primary lg:group-aria-[current=page]:text-brand" />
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
