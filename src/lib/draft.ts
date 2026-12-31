import { useSyncExternalStore } from "react";

// The idea a visitor writes on the home page. It stays in their own browser until
// they are logged in and save the business, so we store nothing about strangers.
const KEY = "aasaas-idea";
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

/** Returns false when the browser does not allow saving. */
export function saveDraft(idea: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ idea, savedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function readDraft(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof saved?.idea === "string" && Date.now() - saved.savedAt < KEEP_MS) return saved.idea;
    localStorage.removeItem(KEY);
    return null;
  } catch {
    return null;
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved in this browser.
  }
}

/** Where to go after logging in: on with the idea, if there is one. */
export const pageAfterLogin = () => (readDraft() ? "/workspaces/new" : "/workspaces");

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** The saved idea. It is null on the server, which cannot see it. */
export const useDraft = () => useSyncExternalStore(subscribe, readDraft, () => null);
