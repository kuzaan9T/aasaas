"use client";

import { useRouter } from "next/navigation";
import type { AgentId } from "@/agents/agents";
import { Chat } from "@/components/chat";
import { ConfirmDelete } from "@/components/confirm-delete";
import { callApi } from "@/lib/api-client";
import type { ChatView } from "@/lib/chat-schema";

type Props = { workspaceId: string; agent: AgentId; agentName: string; initial: ChatView | null; /** A question that is filled in, but not sent. */ draft?: string };

/** The conversation as a page of its own, where it can also be deleted. */
export function Conversation({ initial, ...props }: Props) {
  const router = useRouter();
  const base = `/w/${props.workspaceId}/conversations`;
  return (
    <>
      <Chat key={initial?.id ?? "new"} {...props} initial={initial} onStart={(id) => router.replace(`${base}/${id}`)} />
      {initial && (
        <div className="flex justify-end border-t px-3 py-1">
          <ConfirmDelete
            quiet
            label="Delete conversation"
            title="Delete this conversation?"
            description="All questions and answers in it are removed. Memories you confirmed and figures you approved stay. This action cannot be undone."
            onConfirm={async () => {
              const result = await callApi("DELETE", `/api/v1/workspaces/${props.workspaceId}/conversations/${initial.id}`);
              if (!result.ok) return result.error;
              router.push(base);
              router.refresh();
            }}
          />
        </div>
      )}
    </>
  );
}
