"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icon";

const EVENT = "aasaas-message";
const SHOW_MS = 8_000;

/** Tells the founder what just happened. The message stays while the page behind it changes. */
export const showMessage = (text: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));

/** The place where the newest message appears. The layout holds it once for every page after login. */
export function Messages() {
  const [message, setMessage] = useState<{ text: string; id: number }>();

  useEffect(() => {
    const show = (event: Event) => setMessage({ text: (event as CustomEvent<string>).detail, id: Date.now() });
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(undefined), SHOW_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-60 flex justify-center p-4">
      {message && (
        <p key={message.id} className="pointer-events-auto flex max-w-lg items-center gap-3 rounded-lg border-l-4 border-brand bg-panel py-3 pr-2 pl-4 text-sm font-medium text-white shadow-lg">
          {message.text}
          <button type="button" aria-label="Close this message" onClick={() => setMessage(undefined)} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-white/10"><Icon name="close" /></button>
        </p>
      )}
    </div>
  );
}
