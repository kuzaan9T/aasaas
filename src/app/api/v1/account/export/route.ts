import { apiRoute } from "@/lib/api";
import { exportWorkspace } from "@/lib/export";
import { getFounder } from "@/lib/founder";
import { listMemories } from "@/lib/memory";
import { notificationSettings } from "@/lib/notifications";
import { getTeam } from "@/lib/team";
import { listWorkspaces } from "@/lib/workspaces";

/** Everything the user stored, as one file that other programs can read. */
export const GET = apiRoute(async ({ user }) => {
  const { profile, preferences, theme } = await getFounder(user.id);
  const businesses = [];
  for (const workspace of await listWorkspaces(user.id)) businesses.push(await exportWorkspace(workspace));
  const [team, memories] = await Promise.all([getTeam(user.id), listMemories(user.id)]);
  const aboutMe = memories.filter((m) => m.workspaceId === null).map(({ text, status, source, createdAt }) => ({ text, status, source, createdAt }));
  const data = { exportedAt: new Date(), account: { name: user.name, email: user.email, createdAt: user.createdAt, twoStepLogin: Boolean(user.twoFactorEnabled) }, appearance: theme, profile, preferences, aiTeam: team, notificationSettings: await notificationSettings(user.id), memories: aboutMe, businesses };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="aasaas-my-data.json"', "Cache-Control": "no-store" },
  });
});
