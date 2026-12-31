"use client";

import { useId, useState } from "react";
import { Icon } from "./icon";

type Props = { title: string; /** Beside the title, for example a link. */ side?: React.ReactNode; className?: string; children: React.ReactNode };

/** A panel that is always open on a larger screen. On a phone it opens on request, so that the page stays short. */
export function Fold({ title, side, className = "", children }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <section className={`min-w-0 rounded-2xl border bg-card p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="flex-1 text-lg font-semibold">
          <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center justify-between gap-3 text-left md:hidden">
            {title}<Icon name="chevron" className={`size-4 ${open ? "rotate-180" : ""}`} />
          </button>
          <span className="hidden md:block">{title}</span>
        </h2>
        {side && <div className="hidden md:block">{side}</div>}
      </div>
      <div id={id} className={`mt-4 ${open ? "" : "hidden md:block"}`}>{children}</div>
    </section>
  );
}
