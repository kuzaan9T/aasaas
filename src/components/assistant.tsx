"use client";

import Link from "next/link";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import type { AgentId } from "@/agents/agents";
import { callApi } from "@/lib/api-client";
import { type ChatView, MAX_MESSAGE } from "@/lib/chat-schema";
import { Chat } from "./chat";
import { Icon } from "./icon";
import { Notice } from "./notice";
import { Orb } from "./orb";
import { SidePanel } from "./side-panel";

type Props = {
  workspaceId: string;
  agent: AgentId;
  agentName: string;
  suggestions: string[];
  /** The newest general conversation with this agent. */
  last: { id: string; title: string } | null;
};

/** Ask on the dashboard, read the answer beside it and go on asking. A question is sent only by a click or Enter. */
export function Assistant({ workspaceId, agent, agentName, suggestions, last }: Props) {
  const url = `/api/v1/workspaces/${workspaceId}/conversations`;
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [chat, setChat] = useState<ChatView | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const sending = useRef(false); // a second click must not send, and pay, twice

  /** Shows an existing conversation, or starts one with a question. */
  async function open(request: { id: string } | { question: string }) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(undefined);
    const started = "id" in request ? { ok: true as const, data: { id: request.id } } : await callApi<{ id: string }>("POST", url, { agent, topic: null, text: request.question });
    const view = started.ok ? await callApi<ChatView>("GET", `${url}/${started.data.id}`) : started;
    if (view.ok) {
      setChat(view.data);
      setText("");
    } else setError(Object.values(view.fields ?? {}).flat()[0] ?? view.error);
    sending.current = false;
    setBusy(false);
  }

  return (
    <section aria-labelledby="assistant-title" className="rounded-2xl bg-accent p-5">
      <div className="flex items-center gap-3">
        <Orb className="-ml-1 size-16" />
        <div className="min-w-0">
          <h2 id="assistant-title" className="text-lg leading-snug font-semibold">What should we work on?</h2>
          <p className="text-sm break-words">{agentName} knows this business.</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {suggestions.map((question) => (
          <button key={question} type="button" disabled={busy} onClick={() => open({ question })} className="cursor-pointer rounded-full border border-primary/30 bg-background px-3 py-1.5 text-left text-sm hover:border-primary disabled:opacity-60">{question}</button>
        ))}
      </div>
      <form
        className="mt-3 flex items-center gap-1 rounded-xl border border-input bg-background p-1 pl-3 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) open({ question: text });
        }}
      >
        <input ref={field} aria-label="Ask about your business" placeholder="Ask about your business" value={text} maxLength={MAX_MESSAGE} onChange={(event) => setText(event.target.value)} className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm" />
        <button type="submit" aria-label="Send question" disabled={busy || !text.trim()} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-foreground text-background disabled:cursor-default disabled:opacity-40"><Icon name="open" className="size-4" /></button>
      </form>
      {busy && <p role="status" className="mt-2 text-sm">Opening the conversation…</p>}
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium text-primary">
        {last && <button type="button" disabled={busy} onClick={() => open(last)} className="cursor-pointer underline">Continue last conversation</button>}
        <Link href={`/w/${workspaceId}/boardroom`} className="underline">Discuss with the team</Link>
      </p>
      <Dialog.Root open={chat !== null} onOpenChange={(isOpen) => !isOpen && setChat(null)}>
        <SidePanel agent={agent} title={agentName} about={chat?.title ?? ""} href={chat ? `/w/${workspaceId}/conversations/${chat.id}` : undefined}>
          {chat && <Chat workspaceId={workspaceId} agent={agent} agentName={agentName} initial={chat} />}
        </SidePanel>
      </Dialog.Root>
    </section>
  );
}
