import type { Metadata } from "next";
import { AGENT_IDS, AGENTS } from "@/agents/agents";
import { AdviserMark } from "@/components/adviser-mark";
import { PageTitle } from "@/components/page-title";
import { ROLES } from "@/lib/chat-schema";
import { formatDate } from "@/lib/format-date";
import { requireUserPage } from "@/lib/session";
import { getTeam, nameOf, teamActivity } from "@/lib/team";
import { listWorkspaces } from "@/lib/workspaces";
import { AgentForm, StartConversation } from "./agent-forms";

export const metadata: Metadata = { title: "My AI team" };

export default async function TeamPage() {
  const user = await requireUserPage();
  const [team, activity, workspaces] = await Promise.all([getTeam(user.id), teamActivity(user.id), listWorkspaces(user.id)]);
  const businesses = workspaces.map((w) => ({ id: w.id as string, name: w.name }));
  return (
    <div className="max-w-3xl">
      <PageTitle title="My AI team">Seven specialists work on your businesses. Tell each one how you like to work together, or ask a question directly.</PageTitle>
      <ul className="space-y-5">
        {AGENT_IDS.map((id) => {
          const done = activity[id];
          return (
            <li key={id} className="rounded-lg border bg-card p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <AdviserMark id={id} />
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold break-words">{nameOf(id, team[id])}</h3>
                  {team[id].displayName && <p className="text-sm font-medium">{AGENTS[id].name}</p>}
                  <p className="mt-0.5 text-muted-foreground">{ROLES[id]}</p>
                </div>
              </div>
              <dl className="mt-5 grid gap-x-6 gap-y-3 border-t pt-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Last completed assignment</dt>
                  <dd className="mt-0.5 break-words">{done ? `${done.work}, ${done.business}, ${formatDate(done.last)}` : "Nothing yet"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last 30 days</dt>
                  <dd className="mt-0.5">{done?.count ?? 0} {done?.count === 1 ? "assignment" : "assignments"} completed</dd>
                </div>
              </dl>
              <div className="mt-4 space-y-2">
                <StartConversation agent={id} name={nameOf(id, team[id])} businesses={businesses} />
                <AgentForm key={JSON.stringify(team[id])} agent={id} role={AGENTS[id].name} initial={team[id]} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
