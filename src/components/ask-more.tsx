"use client";

import Link from "next/link";
import { Dialog } from "radix-ui";
import { useState } from "react";
import type { AgentId } from "@/agents/agents";
import { callApi } from "@/lib/api-client";
import type { ChatView, Topic } from "@/lib/chat-schema";
import { AdviserMark } from "./adviser-mark";
import { Chat } from "./chat";
import { Icon } from "./icon";
import { Notice } from "./notice";

type Opened = { conversation: ChatView | null; agent: AgentId; agentName: string; label: string };

/** Asks the agent behind one part of the business. A panel beside the page on a computer, the whole screen on a phone. */
export function AskMore({ workspaceId, about, topic, className = "" }: { workspaceId: string; about: string; topic: Topic; className?: string }) {
  const [opened, setOpened] = useState<Opened>();
  const [error, setError] = useState<string>();
  const [started, setStarted] = useState<string>();

  async function open() {
    setOpened(undefined);
    setError(undefined);
    setStarted(undefined);
    const result = await callApi<Opened>("GET", `/api/v1/workspaces/${workspaceId}/conversations?${new URLSearchParams(topic)}`);
    if (!result.ok) return setError(result.error);
    const { conversation } = result.data;
    setOpened(conversation ? { conversation, agent: conversation.agent, agentName: conversation.agentName, label: conversation.topic?.label ?? "" } : result.data);
  }
  const id = opened?.conversation?.id ?? started;

  return (
    <Dialog.Root onOpenChange={(isOpen) => isOpen && open()}>
      <Dialog.Trigger aria-label={`Ask more about ${about}`} className={`inline-flex cursor-pointer items-center gap-2 py-1 text-sm font-medium text-primary underline-offset-4 hover:underline ${className}`}>
        <Icon name="chat" className="size-4" />Ask more
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 dark:bg-black/60" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col bg-background shadow-2xl sm:left-auto sm:w-[30rem] sm:border-l">
          <header className="flex items-start gap-3 border-b px-5 py-4 sm:px-6">
            {opened && <AdviserMark id={opened.agent} />}
            <div className="min-w-0 flex-1">
              <Dialog.Title className="font-semibold">{opened?.agentName ?? "Ask more"}</Dialog.Title>
              <p className="line-clamp-2 text-sm break-words text-muted-foreground">{opened?.label ?? about}</p>
              {id && <Link href={`/w/${workspaceId}/conversations/${id}`} className="text-sm text-primary underline">Open full conversation</Link>}
            </div>
            <Dialog.Close aria-label="Close" className="-mt-1 -mr-2 grid size-10 cursor-pointer place-items-center rounded-md hover:bg-accent"><Icon name="close" /></Dialog.Close>
          </header>
          {error && <div className="p-5"><Notice>{error}</Notice></div>}
          {!opened && !error && <p role="status" className="p-5 text-muted-foreground">Opening…</p>}
          {opened && <Chat workspaceId={workspaceId} topic={topic} agent={opened.agent} agentName={opened.agentName} initial={opened.conversation} onStart={setStarted} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
