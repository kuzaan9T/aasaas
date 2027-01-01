import { cookies } from "next/headers";
import { connectDb } from "@/lib/db";
import { getFounder } from "@/lib/founder";
import { countUnread } from "@/lib/notifications";
import { requireUserPage } from "@/lib/session";
import { listWorkspaces } from "@/lib/workspaces";
import { Sidebar } from "./sidebar";

/**
 * Every page after login: one sidebar, a short header and the page. Inside a business it is given the id.
 * The settings belong to no business, so there the sidebar keeps the business that was open last ("last").
 */
export async function AppFrame({ workspaceId, children }: { workspaceId: string | "last" | null; children: React.ReactNode }) {
  const user = await requireUserPage();
  const [{ photoUrl, theme }, unread, all, saved] = await Promise.all([
    getFounder(user.id),
    connectDb().then(() => countUnread(user.id)),
    listWorkspaces(user.id), // only the founder's own businesses
    cookies(),
  ]);
  const active = all.filter((w) => !w.archivedAt);
  const last = saved.get("business")?.value;
  const wanted = workspaceId === "last" ? (active.find((w) => w.id === last) ?? active[0])?.id : workspaceId;
  const businesses = all.filter((w) => !w.archivedAt || w.id === wanted).map((w) => ({ id: w.id as string, name: w.name }));
  return (
    <Sidebar
      businesses={businesses}
      current={businesses.find((b) => b.id === wanted) ?? null}
      user={{ name: user.name, email: user.email, photoUrl }}
      unread={unread}
      theme={theme}
      startClosed={saved.get("sidebar")?.value === "closed"}
    >
      {children}
    </Sidebar>
  );
}
