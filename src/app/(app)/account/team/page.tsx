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

export const metadata: Metadata = { title: "Your AI team" };

export default async function TeamPage() {
  const user = await requireUserPage();
  const [team, activity, workspaces] = await Promise.all([getTeam(user.id), teamActivity(user.id), listWorkspaces(user.id)]);
  const businesses = workspaces.map((w) => ({ id: w.id as string, name: w.name }));
  return (
    <div className="max-w-3xl">
      <PageTitle title="Your AI team">Seven specialists work on your businesses. Give each one a name, or tell it how you like to work together.</PageTitle>
      <ul className="divide-y border-y">
        {AGENT_IDS.map((id) => {
          const done = activity[id];
          return (
            <li key={id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 py-4">
              <AdviserMark id={id} />
              <div>
                <h2 className="leading-snug font-semibold break-words">{nameOf(id, team[id])}{team[id].displayName && <span className="font-normal text-muted-foreground">, {AGENTS[id].name}</span>}</h2>
                <p className="text-sm text-muted-foreground">{ROLES[id]}</p>
              </div>
              <div className="col-span-2 mt-1 sm:col-span-1 sm:col-start-2">
                <AgentForm agent={id} role={AGENTS[id].name} setting={team[id]}>
                  <p className="text-sm break-words text-muted-foreground">
                    {done ? `Last completed assignment: ${done.work}, ${done.business}, ${formatDate(done.last)}. ` : "No assignments completed yet. "}
                    {(done?.count ?? 0) > 0 && `${done?.count} in the last 30 days.`}
                  </p>
                  <StartConversation agent={id} name={nameOf(id, team[id])} businesses={businesses} />
                </AgentForm>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
