"use client";

import { useRouter } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { showMessage } from "@/components/messages";
import { callApi } from "@/lib/api-client";

export function DeleteWorkspace({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  return (
    <ConfirmDelete
      label="Delete business"
      title={`Delete ${name}?`}
      description="This permanently deletes the business and all of its records. This action cannot be undone."
      onConfirm={async () => {
        const result = await callApi("DELETE", `/api/v1/workspaces/${id}`);
        if (!result.ok) return result.error;
        showMessage(`“${name}” has been deleted.`);
        router.push("/workspaces");
        router.refresh();
      }}
    />
  );
}
