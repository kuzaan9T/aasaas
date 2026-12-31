import type { Metadata } from "next";
import Link from "next/link";
import { AGENT_IDS, AGENTS } from "@/agents/agents";
import { AdviserMark } from "@/components/adviser-mark";
import { PageTitle } from "@/components/page-title";
import { ROLES } from "@/lib/chat-schema";
import { formatDate } from "@/lib/format-date";
import { loadWorkspace } from "@/lib/load-workspace";
import { requireUserPage } from "@/lib/session";
import { getTeam, nameOf } from "@/lib/team";
import { ConversationModel } from "@/models/conversation";

export const metadata: Metadata = { title: "Conversations" };

export default async function ConversationsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const user = await requireUserPage();
  const [conversations, team] = await Promise.all([
    ConversationModel.find({ workspaceId: workspace._id }).sort({ updatedAt: -1 }).limit(100),
    getTeam(user.id),
  ]);
  const base = `/w/${workspace.id}/conversations`;
  return (
    <div className="max-w-4xl space-y-14">
      <PageTitle title="Conversations">Ask one specialist a question about this business. Only you can see it, and nothing changes without your approval.</PageTitle>
      <section>
        <h2 className="text-xl font-semibold">Start a conversation</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {AGENT_IDS.map((id) => (
            <li key={id}>
              <Link href={`${base}/new?agent=${id}`} className="flex h-full gap-4 rounded-lg border bg-card p-4 hover:border-primary">
                <AdviserMark id={id} />
                <span className="min-w-0">
                  <span className="block font-semibold break-words">{nameOf(id, team[id])}</span>
                  <span className="block text-sm text-muted-foreground">{ROLES[id]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {conversations.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Earlier conversations</h2>
          <ul className="mt-3 divide-y border-y">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link href={`${base}/${c.id}`} className="flex gap-4 py-4 hover:bg-accent sm:px-3">
                  <AdviserMark id={c.agent} small />
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{c.title}</span>
                    <span className="block text-sm break-words text-muted-foreground">
                      {[team[c.agent].displayName || AGENTS[c.agent].name, c.topic?.label, formatDate(c.updatedAt)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
