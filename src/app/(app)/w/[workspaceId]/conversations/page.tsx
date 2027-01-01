import type { Metadata } from "next";
import Link from "next/link";
import { AGENT_IDS, AGENTS } from "@/agents/agents";
import { AdviserMark } from "@/components/adviser-mark";
import { AskBox } from "@/components/ask-box";
import { Disclosure } from "@/components/disclosure";
import { PageTitle } from "@/components/page-title";
import { ROLES } from "@/lib/chat-schema";
import { formatDate } from "@/lib/format-date";
import { loadWorkspace } from "@/lib/load-workspace";
import { requireUserPage } from "@/lib/session";
import { getTeam, nameOf, teamNames } from "@/lib/team";
import { ConversationModel } from "@/models/conversation";

export const metadata: Metadata = { title: "AI Assistant" };

export default async function ConversationsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const user = await requireUserPage();
  const [conversations, team] = await Promise.all([
    ConversationModel.find({ workspaceId: workspace._id }).sort({ updatedAt: -1 }).limit(100),
    getTeam(user.id),
  ]);
  const base = `/w/${workspace.id}/conversations`;
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div>
        <PageTitle title="AI Assistant">Ask a question about this business. Nothing changes without your approval.</PageTitle>
        <AskBox workspaceId={workspace.id} names={teamNames(team)} suggestions={[]} asPage />
      </div>

      <Disclosure summary="Meet your seven specialists" className="border-y py-1.5">
        <ul className="divide-y pb-2">
          {AGENT_IDS.map((id) => (
            <li key={id}>
              <Link href={`${base}/new?agent=${id}`} className="flex items-center gap-4 rounded-md py-3 hover:bg-accent sm:px-3">
                <AdviserMark id={id} small />
                <span className="min-w-0">
                  <span className="block font-medium break-words">{nameOf(id, team[id])}</span>
                  <span className="block text-sm text-muted-foreground">{ROLES[id]}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="border-t pt-3 pb-3"><Link href="/account/team" className="font-medium text-primary underline">Adjust your AI team</Link></p>
      </Disclosure>

      {conversations.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Earlier conversations</h2>
          <ul className="mt-2 divide-y border-y">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link href={`${base}/${c.id}`} className="block py-3.5 hover:bg-accent sm:px-3">
                  <span className="block font-medium break-words">{c.title}</span>
                  <span className="block text-sm break-words text-muted-foreground">
                    {[team[c.agent].displayName || AGENTS[c.agent].name, c.topic?.label, formatDate(c.updatedAt)].filter(Boolean).join(" · ")}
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
