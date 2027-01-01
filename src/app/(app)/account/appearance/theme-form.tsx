"use client";

import { useOptimistic, useTransition } from "react";
import { Notice } from "@/components/notice";
import { useAction } from "@/components/use-action";
import { THEMES, type Theme } from "@/lib/founder-schema";

// The two sets of colours, drawn small. These stay the same in both themes.
const LIGHT = "bg-[#ffffff] [--line:#171717] [--mark:#f56b32]";
const DARK = "bg-[#171717] [--line:#f1f0ed] [--mark:#f56b32]";
const PREVIEW: Record<Theme, string[]> = { light: [LIGHT], dark: [DARK], system: [LIGHT, DARK] };

export function ThemeForm({ theme }: { theme: Theme }) {
  const { error, run } = useAction();
  const [chosen, setChosen] = useOptimistic(theme);
  const [, startTransition] = useTransition();
  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="grid gap-4 sm:grid-cols-3">
        {(Object.keys(THEMES) as Theme[]).map((key) => (
          <label key={key} className="cursor-pointer rounded-lg border border-input bg-card p-3 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <span aria-hidden="true" className="flex h-24 overflow-hidden rounded-md border">
              {PREVIEW[key].map((colours) => (
                <span key={colours} className={`flex flex-1 flex-col gap-2 p-3 ${colours}`}>
                  <span className="h-2 w-1/2 rounded-full bg-(--mark)" />
                  <span className="h-1.5 rounded-full bg-(--line) opacity-60" />
                  <span className="h-1.5 w-3/4 rounded-full bg-(--line) opacity-60" />
                  <span className="mt-auto h-3 w-8 rounded-sm bg-(--mark)" />
                </span>
              ))}
            </span>
            <span className="mt-3 flex items-center gap-2 font-medium">
              <input
                type="radio"
                name="theme"
                checked={chosen === key}
                onChange={() =>
                  startTransition(async () => {
                    setChosen(key);
                    await run("PUT", "/api/v1/account/appearance", { theme: key });
                  })
                }
                className="size-4 accent-primary"
              />
              {THEMES[key]}
            </span>
          </label>
        ))}
      </div>
      {error && <div className="mt-4"><Notice>{error}</Notice></div>}
      <p className="mt-4 text-sm text-muted-foreground">The home page and the login page follow your last choice on this device.</p>
    </fieldset>
  );
}
