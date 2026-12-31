import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The browser's own select, styled like the other inputs. It works best on phones and with keyboards. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-md border border-input bg-card px-3 text-base aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}
