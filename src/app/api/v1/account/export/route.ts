import { apiRoute } from "@/lib/api";
import { exportWorkspace } from "@/lib/export";
import { getFounder } from "@/lib/founder";
import { listWorkspaces } from "@/lib/workspaces";

/** Everything the user stored, as one file that other programs can read. */
export const GET = apiRoute(async ({ user }) => {
  const { profile, preferences } = await getFounder(user.id);
  const businesses = [];
  for (const workspace of await listWorkspaces(user.id)) businesses.push(await exportWorkspace(workspace));
  const data = { exportedAt: new Date(), account: { name: user.name, email: user.email, createdAt: user.createdAt }, profile, preferences, businesses };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": 'attachment; filename="aasaas-my-data.json"', "Cache-Control": "no-store" },
  });
});
