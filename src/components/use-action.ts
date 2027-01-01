"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { callApi } from "@/lib/api-client";
import { showMessage } from "./messages";

type Answer = { id?: string; runId?: string | null; message?: string };

/**
 * Sends a change to the API, keeps its busy and error state, and refreshes the page when it worked.
 * `done` is shown to the founder afterwards, unless the API describes the result itself.
 */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  /** The first problem of each field, for forms that show it beside the field. */
  const [fields, setFields] = useState<Record<string, string | undefined>>({});
  // A second click can arrive before the button is drawn as disabled. It must not send, and pay, twice.
  const sending = useRef(false);
  // Busy until the new page is there, so nobody can act on the old one in between.
  const [refreshing, startRefresh] = useTransition();

  async function run(method: "POST" | "PUT" | "DELETE", url: string, body?: unknown, goTo?: (data: Answer | null) => string | null, done?: string) {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    setError(undefined);
    setFields({});
    const result = await callApi<Answer | null>(method, url, body);
    sending.current = false;
    setBusy(false);
    if (!result.ok) {
      const problems = Object.entries(result.fields ?? {}).map(([name, texts]) => [name, texts[0]] as const);
      setFields(Object.fromEntries(problems));
      setError(problems[0]?.[1] ?? result.error);
      return false;
    }
    const message = result.data?.message ?? done;
    if (message) showMessage(message);
    const target = goTo?.(result.data);
    startRefresh(() => {
      if (target) router.push(target);
      router.refresh();
    });
    return true;
  }
  return { busy: busy || refreshing, error, fields, run };
}
