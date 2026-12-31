"use client";

import { useRouter } from "next/navigation";
import { callApi } from "@/lib/api-client";
import { ConfirmDelete } from "./confirm-delete";

/** Deletes one record after a confirmation. */
export function ConfirmDeleteItem({ url, title, description }: { url: string; title: string; description: string }) {
  const router = useRouter();
  return (
    <ConfirmDelete
      quiet
      label="Delete"
      title={title}
      description={description}
      onConfirm={async () => {
        const result = await callApi("DELETE", url);
        if (!result.ok) return result.error;
        router.refresh();
      }}
    />
  );
}
