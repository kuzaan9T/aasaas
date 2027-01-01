import { useEffect, useState, useSyncExternalStore } from "react";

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

/** Where to go after logging in: back to the page that asked for the login, on with the idea, or to the start page, which opens the right business. */
export const pageAfterLogin = (next?: string | null) => next ?? (readDraft() ? "/workspaces/new" : "/start");

// A business that is half filled in. It stays in this tab only, belongs to one user and is removed when they log out.
const FORM = "aasaas-business-form";

export function saveForm(userId: string, form: unknown) {
  try {
    sessionStorage.setItem(FORM, JSON.stringify({ userId, form }));
  } catch {
    // Without storage the form works as before, only without a copy.
  }
}

export function readForm(userId: string): unknown {
  try {
    const saved = JSON.parse(sessionStorage.getItem(FORM) ?? "null");
    return saved?.userId === userId ? saved.form : null;
  } catch {
    return null;
  }
}

/** When a founder logs out, nothing they wrote stays in this tab. */
export function clearForm() {
  try {
    for (const key of Object.keys(sessionStorage)) if (key === FORM || key.startsWith(MESSAGE)) sessionStorage.removeItem(key);
  } catch {
    // Nothing was saved in this tab.
  }
}

// A question to the AI team that was written but not sent.
const MESSAGE = "aasaas-message:";

/** Text of a question that survives a reload or another page. It stays in this tab until it is sent. */
export function useUnsent(place: string, initial = "") {
  const key = MESSAGE + place;
  const [text, setText] = useState(initial);
  useEffect(() => {
    try {
      const kept = sessionStorage.getItem(key);
      // Afterwards, because the first drawing must be the same as on the server, which cannot see this tab.
      if (kept) queueMicrotask(() => setText((now) => now || kept));
    } catch {
      // Without storage the field works as before, only without a copy.
    }
  }, [key]);
  function change(value: string) {
    setText(value);
    try {
      if (value) sessionStorage.setItem(key, value);
      else sessionStorage.removeItem(key);
    } catch {
      // See above.
    }
  }
  return [text, change] as const;
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** The saved idea. It is null on the server, which cannot see it. */
export const useDraft = () => useSyncExternalStore(subscribe, readDraft, () => null);
