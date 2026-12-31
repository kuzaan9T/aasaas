import type { Metadata } from "next";
import { isValidObjectId } from "mongoose";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AGENTS } from "@/agents/agents";
import { AdviserMark } from "@/components/adviser-mark";
import { agentId } from "@/lib/chat-schema";
import { viewConversation } from "@/lib/conversations";
import { loadWorkspace } from "@/lib/load-workspace";
import { requireUserPage } from "@/lib/session";
import { getTeam, nameOf } from "@/lib/team";
import { ConversationModel } from "@/models/conversation";
import { Conversation } from "./conversation";

export const metadata: Metadata = { title: "Conversation" };

type Props = { params: Promise<{ workspaceId: string; conversationId: string }>; searchParams: Promise<{ agent?: string; question?: string }> };

/** An earlier conversation, or "new?agent=..." for one that starts with the first question. */
export default async function ConversationPage({ params, searchParams }: Props) {
  const { workspaceId, conversationId } = await params;
  const workspace = await loadWorkspace(workspaceId);
  const user = await requireUserPage();
  const { agent: asked, question } = await searchParams;
  const wanted = agentId.safeParse(asked);
  const saved = isValidObjectId(conversationId) ? await ConversationModel.findOne({ _id: conversationId, workspaceId: workspace._id }) : null;
  if (!saved && !(conversationId === "new" && wanted.success)) notFound();
  const chat = saved && (await viewConversation(workspace, user.id, saved));
  const agent = chat?.agent ?? wanted.data ?? "project_manager";
  const name = nameOf(agent, (await getTeam(user.id))[agent]);
  return (
    <div className="flex h-[calc(100dvh-12rem)] min-h-[32rem] max-w-3xl flex-col overflow-hidden rounded-lg border bg-background lg:h-[calc(100dvh-10rem)]">
      <header className="flex flex-wrap items-start gap-x-4 gap-y-3 border-b bg-card px-5 py-4 sm:px-6">
        <AdviserMark id={agent} />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold break-words">{name}</h2>
          <p className="text-sm break-words text-muted-foreground">
            {name !== AGENTS[agent].name && `${AGENTS[agent].name}. `}
            {chat?.topic ? <>About <Link href={chat.topic.href} className="text-primary underline">{chat.topic.label}</Link></> : `About ${workspace.name}`}
          </p>
        </div>
      </header>
      <Conversation workspaceId={workspace.id} agent={agent} agentName={name} initial={chat} draft={chat ? "" : question} />
    </div>
  );
}
