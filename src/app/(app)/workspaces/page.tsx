import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUserPage } from "@/lib/session";
import { STAGES } from "@/lib/workspace-schema";
import { listWorkspaces } from "@/lib/workspaces";

export const metadata: Metadata = { title: "Your businesses" };

export default async function WorkspacesPage() {
  const user = await requireUserPage();
  const workspaces = await listWorkspaces(user.id);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Your businesses</h1>
        {workspaces.length > 0 && (
          <Button asChild>
            <Link href="/workspaces/new">Add a business</Link>
          </Button>
        )}
      </div>
      {workspaces.length === 0 ? (
        <div className="rounded-md border bg-card p-6">
          <p>You have not added a business yet. Start with the idea; the details can wait.</p>
          <Button asChild className="mt-4">
            <Link href="/workspaces/new">Add your first business</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y rounded-md border bg-card">
          {workspaces.map((w) => (
            <li key={w.id}>
              <Link href={`/w/${w.id}`} className="block px-4 py-4 hover:bg-muted">
                <span className="font-medium">{w.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {[w.city, w.country, STAGES[w.stage]].filter(Boolean).join(", ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
