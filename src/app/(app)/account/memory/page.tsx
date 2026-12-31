import type { Metadata } from "next";
import Link from "next/link";
import { AGENTS } from "@/agents/agents";
import { PageTitle } from "@/components/page-title";
import { formatDate } from "@/lib/format-date";
import { getFounder } from "@/lib/founder";
import { listMemories } from "@/lib/memory";
import { requireUserPage } from "@/lib/session";
import { listWorkspaces } from "@/lib/workspaces";
import { type MemoryView, MemoryList, NewMemory } from "./memory-list";

export const metadata: Metadata = { title: "AI memory" };

export default async function MemoryPage() {
  const user = await requireUserPage();
  const [memories, workspaces, { preferences }] = await Promise.all([listMemories(user.id), listWorkspaces(user.id), getFounder(user.id)]);
  const names = new Map(workspaces.map((w) => [w.id as string, w.name]));
  const items: MemoryView[] = memories.map((m) => ({
    id: String(m._id),
    text: m.text,
    scope: m.scope,
    status: m.status,
    business: (m.workspaceId && names.get(String(m.workspaceId))) ?? "",
    origin: `${m.source === "founder" ? "Added by you" : `Suggested by the ${AGENTS[m.source].name}`}, ${formatDate(m.createdAt)}`,
    conversation: m.conversationId && m.workspaceId ? `/w/${m.workspaceId}/conversations/${m.conversationId}` : null,
  }));
  return (
    <div className="max-w-3xl space-y-12">
      <PageTitle title="AI memory">
        Short notes that your AI team keeps in mind. Only notes you added or confirmed are used, and a note about one business is never used for another.
      </PageTitle>
      {!preferences.enabled && (
        <p className="border-l-4 border-brand pl-4">Your AI team does not use these notes now, because personal advice is switched off in your <Link href="/account/preferences" className="text-primary underline">Founder preferences</Link>.</p>
      )}
      <NewMemory businesses={[...names]} />
      <MemoryList items={items} />
    </div>
  );
}
