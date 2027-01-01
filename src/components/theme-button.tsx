"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { callApi } from "@/lib/api-client";
import type { Theme } from "@/lib/founder-schema";
import { remember } from "@/lib/remember";
import { Icon } from "./icon";

/** Light or dark on the pages before login. The browser remembers it, and for a founder who is logged in also the account. */
export function ThemeButton({ theme, loggedIn }: { theme: Theme; loggedIn?: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      aria-label={`Use the ${next} theme`}
      disabled={busy}
      onClick={() =>
        start(async () => {
          remember("theme", next);
          if (loggedIn) await callApi("PUT", "/api/v1/account/appearance", { theme: next });
          router.refresh();
        })
      }
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-white/10 focus-visible:outline-white"
    >
      <Icon name={theme === "dark" ? "sun" : "moon"} />
    </button>
  );
}
