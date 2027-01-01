"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";
import type { AgentId } from "@/agents/agents";
import { callApi } from "@/lib/api-client";
import type { ChatView, Topic } from "@/lib/chat-schema";
import { Chat } from "./chat";
import { Icon } from "./icon";
import { Notice } from "./notice";
import { SidePanel } from "./side-panel";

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
      <SidePanel agent={opened?.agent} title={opened?.agentName ?? "Ask more"} about={opened?.label ?? about} href={id && `/w/${workspaceId}/conversations/${id}`}>
        {error && <div className="p-5"><Notice>{error}</Notice></div>}
        {!opened && !error && <p role="status" className="p-5 text-muted-foreground">Opening…</p>}
        {opened && <Chat workspaceId={workspaceId} topic={topic} agent={opened.agent} agentName={opened.agentName} initial={opened.conversation} onStart={setStarted} inPanel />}
      </SidePanel>
    </Dialog.Root>
  );
}
