"use client";

import { Button } from "./ui/button";
import { Notice } from "./notice";
import { useAction } from "./use-action";

/** Shown on every page of an archived business. */
export function ArchivedNotice({ id }: { id: string }) {
  const { busy, error, run } = useAction();
  return (
    <div className="mb-8 space-y-3 border-l-4 border-brand bg-card p-4">
      <p>This business is archived. You can read everything, but your AI team does not work on it and nothing can be changed.</p>
      <Button variant="outline" disabled={busy} onClick={() => run("PUT", `/api/v1/workspaces/${id}/archive`, { archived: false }, undefined, "This business is active again.")}>{busy ? "Restoring…" : "Restore business"}</Button>
      {error && <Notice>{error}</Notice>}
    </div>
  );
}
