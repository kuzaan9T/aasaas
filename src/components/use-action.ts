"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { callApi } from "@/lib/api-client";

type Id = { id?: string; runId?: string | null };

/** Sends a change to the API, keeps its busy and error state, and refreshes the page when it worked. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function run(method: "POST" | "PUT" | "DELETE", url: string, body?: unknown, goTo?: (data: Id | null) => string | null) {
    setBusy(true);
    setError(undefined);
    const result = await callApi<Id | null>(method, url, body);
    setBusy(false);
    if (!result.ok) {
      const detail = Object.values(result.fields ?? {}).flat()[0];
      setError(detail ?? result.error);
      return false;
    }
    const target = goTo?.(result.data);
    if (target) router.push(target);
    router.refresh();
    return true;
  }
  return { busy, error, run };
}
