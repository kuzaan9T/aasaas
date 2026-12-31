import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  waiting: "border-input bg-card text-foreground",
  active: "border-primary bg-accent text-primary",
  stuck: "border-destructive bg-destructive/8 text-destructive",
  done: "border-primary bg-primary text-primary-foreground",
};

/** A status that can be changed where it is shown. Still the browser's own select, so it works on every phone. */
export function StatusSelect({ tone, className, ...props }: ComponentProps<"select"> & { tone: keyof typeof TONES }) {
  return (
    <span className={cn("relative inline-block", TONES[tone], "rounded-full border-0 bg-transparent", className)}>
      <select className={cn("h-10 w-full cursor-pointer appearance-none rounded-full border pr-9 pl-4 text-sm font-medium disabled:opacity-60 [&>option]:bg-card [&>option]:text-foreground", TONES[tone])} {...props} />
      <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute top-3 right-3 size-4 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6l4 4 4-4" />
      </svg>
    </span>
  );
}
