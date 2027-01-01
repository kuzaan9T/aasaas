import { redirect } from "next/navigation";
import { requireUserPage } from "@/lib/session";
import { listWorkspaces } from "@/lib/workspaces";

/** Where the founder goes after logging in: the only business, the list of several, or the form for the first one. */
export default async function StartPage() {
  const user = await requireUserPage();
  const all = await listWorkspaces(user.id);
  const active = all.filter((w) => !w.archivedAt);
  if (all.length === 0) redirect("/workspaces/new");
  redirect(active.length === 1 && active[0] ? `/w/${active[0].id}` : "/workspaces");
}
