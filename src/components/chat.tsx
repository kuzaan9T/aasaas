"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import type { AgentId } from "@/agents/agents";
import { callApi } from "@/lib/api-client";
import { type ChatMessage, type ChatView, MAX_MESSAGE, MEMORY_SCOPES, ROLES, type Topic } from "@/lib/chat-schema";
import { AdviserMark } from "./adviser-mark";
import { Claims, countBasis } from "./claims";
import { Disclosure } from "./disclosure";
import { useUnsent } from "@/lib/draft";
import { Icon } from "./icon";
import { Notice } from "./notice";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

type Props = {
  workspaceId: string;
  agent: AgentId;
  agentName: string;
  /** An existing conversation. Without one, the first question starts it. */
  initial: ChatView | null;
  topic?: Topic;
  /** Text that is filled in, but sent only by the founder. */
  draft?: string;
  /** Called with the id of a conversation that was just started. */
  onStart?: (id: string) => void;
  /** In the panel beside a page. There the question field is ready at once. */
  inPanel?: boolean;
};

const QUESTIONS = ["Explain this in simpler words.", "How certain is this?", "What should I do first?"];

/** One conversation with one agent. The answer is written by the worker, so closing the page does not stop it. */
export function Chat({ workspaceId, agent, agentName, initial, topic, draft: prepared = "", onStart, inPanel }: Props) {
  const url = `/api/v1/workspaces/${workspaceId}/conversations`;
  const [chat, setChat] = useState(initial);
  const [text, setText] = useUnsent(`${workspaceId}:${initial?.id ?? [agent, topic?.id, topic?.part].join(":")}`, prepared.slice(0, MAX_MESSAGE));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const list = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const id = chat?.id;
  const working = chat?.run?.working ?? false;
  const sending = useRef(false); // a question is paid AI work, so a second click must not send it twice
  /** A question that is on its way. It shows at once, like a message in any other chat. */
  const [asked, setAsked] = useState<string>();
  const [draft, setDraft] = useState("");
  const writing = draft !== "";
  const count = (chat?.messages.length ?? 0) + (asked ? 1 : 0);

  const load = useCallback(async (which: string) => {
    const result = await callApi<ChatView>("GET", `${url}/${which}`);
    setAsked(undefined);
    if (result.ok) setChat(result.data);
    else setError(result.error);
  }, [url]);

  useEffect(() => {
    if (!id || !working) return;
    // Reads along while the agent writes. When nobody is writing any more, the checked answer is there.
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    async function follow() {
      const result = document.hidden ? null : await callApi<{ draft: string | null }>("GET", `${url}/${id}/draft`);
      if (stopped) return;
      if (result?.ok && result.data.draft === null) await load(id ?? "");
      else if (result?.ok) setDraft(result.data.draft ?? "");
      if (!stopped) timer = setTimeout(follow, result?.ok === false ? 2_000 : 300);
    }
    follow();
    return () => {
      stopped = true;
      clearTimeout(timer);
      setDraft("");
    };
  }, [id, working, load, url]);
  useEffect(() => {
    // A new message shows from its first line. The page around the conversation does not move.
    const last = [...(list.current?.querySelectorAll("[data-message]") ?? [])].at(-1);
    if (!list.current || !last) return;
    list.current.scrollTop += last.getBoundingClientRect().top - list.current.getBoundingClientRect().top - 20;
    // Figures that wait for a decision: the buttons below them must be in view.
    const waiting = last.querySelector("[data-waiting]");
    if (waiting) list.current.scrollTop += Math.max(0, waiting.getBoundingClientRect().bottom - list.current.getBoundingClientRect().bottom + 20);
  }, [count, working, writing]);

  /** Does one action, then shows the conversation as the server has it. */
  async function act(request: () => ReturnType<typeof callApi<{ id: string } | null>>) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(undefined);
    const result = await request();
    if (result.ok) await load(result.data?.id ?? id ?? "");
    else setError(Object.values(result.fields ?? {}).flat()[0] ?? result.error);
    sending.current = false;
    setBusy(false);
    return result.ok ? result.data : undefined;
  }

  async function send(question: string) {
    setAsked(question);
    setText("");
    const done = await act(() => (id ? callApi("POST", `${url}/${id}`, { text: question }) : callApi("POST", url, { agent, topic: topic ?? null, text: question })));
    setAsked(undefined);
    if (!done) return setText(question); // not sent: nothing is lost
    if (!id) onStart?.(done.id);
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() && !busy && !working && !sending.current) send(text);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={list} className="relative min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6" aria-live="polite">
        {count === 0 && (
          <div>
            <p className="leading-relaxed text-muted-foreground">{ROLES[agent]} {agentName} knows this business and answers only here. Nothing in your plan changes without your approval.</p>
            {topic && (
              <div className="mt-4 flex flex-wrap gap-2">
                {QUESTIONS.map((question) => (
                  <button key={question} type="button" disabled={busy} onClick={() => !sending.current && send(question)} className="cursor-pointer rounded-full border border-input bg-card px-4 py-2 text-sm hover:border-primary disabled:opacity-60">{question}</button>
                ))}
              </div>
            )}
          </div>
        )}
        {chat?.messages.map((message) =>
          message.role === "founder" ? (
            <Question key={message.id} text={message.text} />
          ) : (
            <article key={message.id} data-message aria-label={`Answer from ${agentName}`} className="flex gap-3">
              <AdviserMark id={agent} small />
              <div className="min-w-0 flex-1 space-y-4">
                <p className="leading-relaxed break-words whitespace-pre-line">{message.text}</p>
                {message.basedOn.length > 0 && (
                  <Disclosure summary={`Based on ${countBasis(message.basedOn)}`} className="text-sm">
                    <div className="pb-2 text-base"><Claims items={message.basedOn} sources={chat.sources} /></div>
                  </Disclosure>
                )}
                {message.proposal && (
                  <Proposal proposal={message.proposal} workspaceId={workspaceId} messageId={message.id} busy={busy}
                    onDecide={async (approve) => {
                      await act(() => callApi("POST", `${url}/${id}/proposals/${message.id}`, { approve }));
                      router.refresh(); // the page behind shows the same figures
                    }} />
                )}
                {message.memory && (
                  <section className="rounded-md border border-dashed border-input p-4 text-sm">
                    <h4 className="font-semibold">Should your AI team remember this?</h4>
                    <p className="mt-1 break-words">“{message.memory.text}” <span className="text-muted-foreground">({MEMORY_SCOPES[message.memory.scope].toLowerCase()})</span></p>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" disabled={busy} onClick={() => act(() => callApi("PUT", `/api/v1/account/memory/${message.memory?.id}`, { confirm: true }))}>Remember</Button>
                      <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(() => callApi("DELETE", `/api/v1/account/memory/${message.memory?.id}`))}>No, thanks</Button>
                    </div>
                  </section>
                )}
              </div>
            </article>
          ),
        )}
        {asked && <Question text={asked} />}
        {writing && (
          // Screen readers get the finished answer instead of every new word.
          <div aria-hidden="true" data-message className="flex gap-3">
            <AdviserMark id={agent} small />
            <Typing text={draft} />
          </div>
        )}
        {(working || asked) && (
          <p role="status" className={writing ? "sr-only" : "flex items-center gap-3 text-muted-foreground"}>
            <AdviserMark id={agent} small />
            <span aria-hidden="true" className="size-2.5 animate-pulse rounded-full bg-brand motion-reduce:animate-none" />
            {agentName} is preparing an answer
          </p>
        )}
        {chat?.run?.error && !asked && (
          <div className="space-y-3">
            <Notice>{chat.run.error}</Notice>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => act(async () => {
              const retried = await callApi<{ id: string }>("POST", `/api/v1/workspaces/${workspaceId}/runs/${chat.run?.id}`, { action: "retry" });
              return retried.ok ? { ok: true, data: null } : retried;
            })}>Try again</Button>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="space-y-3 border-t bg-card px-5 py-4 sm:px-6">
        {error && <Notice>{error}</Notice>}
        <div className="flex items-end gap-3">
          <Textarea
            autoFocus={inPanel}
            aria-label="Your question" placeholder="Ask a question" rows={2} maxLength={MAX_MESSAGE} value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && submit(event)}
            className="max-h-40 min-h-12 resize-none"
          />
          <button type="submit" aria-label="Send" disabled={busy || working || !text.trim()} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-background disabled:cursor-default disabled:opacity-40"><Icon name="up" /></button>
        </div>
        <p className="text-xs text-muted-foreground">AI can make mistakes. Check important information.</p>
      </form>
    </div>
  );
}

const Question = ({ text }: { text: string }) => (
  <p data-message className="ml-auto w-fit max-w-[85%] rounded-lg bg-secondary px-4 py-3 leading-relaxed break-words whitespace-pre-line"><span className="sr-only">You: </span>{text}</p>
);

/** The text arrives in pieces. This shows it evenly, a few letters at a time. */
function Typing({ text }: { text: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setShown((n) => Math.min(text.length, n + Math.ceil((text.length - n) / 10))), 30);
    return () => clearInterval(timer);
  }, [text]);
  return (
    <p className="min-w-0 flex-1 leading-relaxed break-words whitespace-pre-line">
      {text.slice(0, shown)}<span className="ml-1 inline-block h-4 w-2 animate-pulse rounded-sm bg-brand align-middle motion-reduce:animate-none" />
    </p>
  );
}

const DECIDED = { approved: "You approved these figures.", rejected: "You rejected these figures.", outdated: "Your figures have changed since this answer, so it can no longer be approved." };

/** New figures beside the current ones, and what the founder can do with them. */
function Proposal({ proposal, workspaceId, messageId, busy, onDecide }: {
  proposal: NonNullable<ChatMessage["proposal"]>;
  workspaceId: string;
  messageId: string;
  busy: boolean;
  onDecide: (approve: boolean) => void;
}) {
  const question = `Should we change our figures? The question was: ${proposal.reason}`.slice(0, 480);
  return (
    <section data-waiting={proposal.status === "open" || undefined} className="rounded-lg border-2 border-primary bg-card">
      <h4 className="px-4 pt-4 font-semibold">Calculated comparison</h4>
      <div className="overflow-x-auto px-3 sm:px-4">
        <table className="mt-2 w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground"><th className="py-2 pr-3 font-medium"><span className="sr-only">Figure</span></th><th className="py-2 pr-3 text-right font-medium">Now</th><th className="py-2 text-right font-medium">After</th></tr>
          </thead>
          <tbody className="divide-y">
            {proposal.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="py-2 pr-3 text-left font-normal">{row.label}</th>
                <td className="py-2 pr-3 text-right text-muted-foreground">{row.before}</td>
                <td className="py-2 text-right font-semibold">{row.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {proposal.status === "open" ? (
        <div className="mt-2 border-t p-4">
          <p className="text-sm text-muted-foreground">Your figures stay as they are until you approve.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => onDecide(true)}>Approve</Button>
            <Button size="sm" variant="outline" asChild><Link href={`/w/${workspaceId}/finances?proposal=${messageId}`}>Modify</Link></Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onDecide(false)}>Reject</Button>
            <Button size="sm" variant="ghost" asChild><Link href={`/w/${workspaceId}/boardroom?question=${encodeURIComponent(question)}`}>Discuss in Boardroom</Link></Button>
          </div>
        </div>
      ) : (
        <p className="mt-2 border-t p-4 text-sm font-medium">{DECIDED[proposal.status]}</p>
      )}
    </section>
  );
}
