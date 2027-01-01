"use client";

import { useEffect, useState } from "react";
import { SESSION_ENDED } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { loginPath } from "@/lib/return-to";
import { showMessage } from "./messages";

/**
 * Appears when saving fails because the session has ended. The founder logs in in a second tab,
 * so the page with the unsaved text stays open. Coming back here is enough to continue.
 */
export function SessionEnded({ userId }: { userId: string }) {
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const show = () => setEnded(true);
    window.addEventListener(SESSION_ENDED, show);
    return () => window.removeEventListener(SESSION_ENDED, show);
  }, []);
  useEffect(() => {
    if (!ended) return;
    async function check() {
      const { data } = await authClient.getSession().catch(() => ({ data: null }));
      if (!data) return;
      // Somebody else logged in: this page is not theirs.
      if (data.user.id !== userId) return window.location.replace("/workspaces");
      setEnded(false);
      showMessage("You are logged in again. Your text is still here, so you can save it now.");
    }
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [ended, userId]);

  if (!ended) return null;
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-70 border-b-4 border-brand bg-panel px-4 py-4 text-white shadow-lg sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="min-w-0 flex-1 basis-72"><b>Your session has ended.</b> Nothing on this page is lost. Log in in a new tab, then come back here and save again.</p>
        <a href={loginPath("/logged-in", true)} target="_blank" rel="noopener" className="rounded-md bg-button px-4 py-2 font-medium text-button-foreground hover:bg-button/90">Log in in a new tab</a>
      </div>
    </div>
  );
}
