"use client";

import type { FormEvent } from "react";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/components/use-action";

export function UploadForm({ workspaceId }: { workspaceId: string }) {
  const { busy, error, run } = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run("POST", `/api/v1/workspaces/${workspaceId}/documents`, new FormData(event.currentTarget), undefined, "Your document has been uploaded. AI is reading it now.");
  }
  return (
    <form onSubmit={submit} className="mt-4 space-y-4">
      <Field id="file" label="File" hint="PDF, TXT or CSV. Maximum size 5 MB.">
        <Input type="file" name="file" accept=".pdf,.txt,.csv" required />
      </Field>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" variant="outline" disabled={busy}>{busy ? "Uploading…" : "Upload document"}</Button>
    </form>
  );
}
