"use client";

import { useEffect } from "react";

const QUESTION = "You have changes that are not saved. Leave this page without saving them?";

/** Asks before a click on a link, the Back button, a reload or closing the tab throws away what the founder typed. Silent while it is being saved. */
export function useUnsaved(changed: boolean) {
  useEffect(() => {
    if (!changed) return;
    const leave = (event: BeforeUnloadEvent) => event.preventDefault(); // the browser shows its own question
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      const stays = !link || link.target === "_blank" || link.hasAttribute("download") || link.getAttribute("href")?.startsWith("#") || event.ctrlKey || event.metaKey || event.shiftKey;
      if (stays || window.confirm(QUESTION)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    // Back and Forward between pages of Aasaas. Older browsers do not know "navigation" and do not ask.
    const back = (event: NavigateEvent) => {
      if (event.navigationType === "traverse" && event.cancelable && !window.confirm(QUESTION)) event.preventDefault();
    };
    window.navigation?.addEventListener("navigate", back);
    window.addEventListener("beforeunload", leave);
    window.addEventListener("click", follow, true); // before the link itself reacts
    return () => {
      window.navigation?.removeEventListener("navigate", back);
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("click", follow, true);
    };
  }, [changed]);
}
