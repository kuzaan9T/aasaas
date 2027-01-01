"use client";

import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { type FormEvent, useRef, useState } from "react";
import type { AgentId } from "@/agents/agents";
import { callApi } from "@/lib/api-client";
import { type ChatView, MAX_MESSAGE, ROLES } from "@/lib/chat-schema";
import { useUnsent } from "@/lib/draft";
import { Chat } from "./chat";
import { Icon } from "./icon";
import { Notice } from "./notice";
import { SidePanel } from "./side-panel";

type Props = {
  workspaceId: string;
  /** Every specialist with the name the founder gave them. */
  names: Record<AgentId, string>;
  suggestions: string[];
  /** The newest conversation. */
  last?: { id: string; title: string } | null;
  /** Opens the conversation as a page instead of beside this one. */
  asPage?: boolean;
};

/** Ask the AI team. A question is sent only by a click or Enter, and one question is one paid answer. */
export function AskBox({ workspaceId, names, suggestions, last, asPage }: Props) {
  const url = `/api/v1/workspaces/${workspaceId}/conversations`;
  const router = useRouter();
  const [agent, setAgent] = useState<AgentId>("project_manager");
  const [text, setText] = useUnsent(workspaceId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [chat, setChat] = useState<ChatView | null>(null);
  const sending = useRef(false); // a second click must not send, and pay, twice

  /** Shows an existing conversation, or starts one with a question. */
  async function open(request: { id: string } | { question: string }) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(undefined);
    const started = "id" in request ? { ok: true as const, data: { id: request.id } } : await callApi<{ id: string }>("POST", url, { agent, topic: null, text: request.question });
    if (started.ok && "question" in request) setText("");
    if (started.ok && asPage) return router.push(`/w/${workspaceId}/conversations/${started.data.id}`); // stays busy until the page is there
    const view = started.ok ? await callApi<ChatView>("GET", `${url}/${started.data.id}`) : started;
    if (view.ok) setChat(view.data);
    else setError(Object.values(view.fields ?? {}).flat()[0] ?? view.error);
    sending.current = false;
    setBusy(false);
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) open({ question: text });
  };

  return (
    <div>
      <form onSubmit={submit} className="rounded-lg border border-input bg-card p-2 pl-4 has-[textarea:focus-visible]:outline-2 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-ring">
        <textarea
          aria-label="Your question" placeholder="What would you like to discuss?" rows={2} maxLength={MAX_MESSAGE} value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && submit(event)}
          className="field-sizing-content max-h-48 min-h-15 w-full resize-none bg-transparent pt-2 text-base leading-relaxed outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="relative -ml-2 flex min-w-0 items-center rounded-md hover:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-ring">
            <span className="sr-only">Specialist</span>
            <Icon name="user" className="pointer-events-none absolute left-2 size-5" />
            <select value={agent} onChange={(event) => setAgent(event.target.value as AgentId)} className="h-11 min-w-0 cursor-pointer appearance-none truncate bg-transparent pr-8 pl-9.5 text-[0.9375rem] font-medium outline-none [&>option]:bg-card">
              {(Object.keys(names) as AgentId[]).map((id) => <option key={id} value={id}>{names[id]}</option>)}
            </select>
            <Icon name="chevron" className="pointer-events-none absolute right-2 size-4" />
          </label>
          <button type="submit" aria-label="Send question" disabled={busy || !text.trim()} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-background disabled:cursor-default disabled:opacity-40"><Icon name="up" /></button>
        </div>
      </form>
      {agent !== "project_manager" && <p className="mt-2 text-sm text-muted-foreground">{ROLES[agent]}</p>}
      <div className="mt-1.5 flex flex-wrap gap-x-7 text-[0.9375rem] text-muted-foreground">
        {suggestions.map((question) => (
          <button key={question} type="button" disabled={busy} onClick={() => open({ question })} className="flex min-h-11 cursor-pointer items-center gap-2 text-left hover:text-foreground disabled:opacity-60 lg:min-h-9">{question}<Icon name="open" className="size-4" /></button>
        ))}
        {last && <button type="button" disabled={busy} onClick={() => open(last)} className="flex min-h-11 cursor-pointer items-center gap-2 font-medium text-primary hover:underline disabled:opacity-60 lg:ml-auto lg:min-h-9">Continue last conversation</button>}
      </div>
      {busy && <p role="status" className="mt-2 text-sm">Opening the conversation…</p>}
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
      <Dialog.Root open={chat !== null} onOpenChange={(isOpen) => !isOpen && setChat(null)}>
        <SidePanel agent={chat?.agent} title={chat?.agentName ?? ""} about={chat?.title ?? ""} href={chat ? `/w/${workspaceId}/conversations/${chat.id}` : undefined}>
          {chat && <Chat workspaceId={workspaceId} agent={chat.agent} agentName={chat.agentName} initial={chat} inPanel />}
        </SidePanel>
      </Dialog.Root>
    </div>
  );
}
