import Link from "next/link";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { STAGES } from "@/lib/workspace-schema";
import { recentActions } from "@/lib/workspaces";

export default async function OverviewPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const actions = await recentActions(workspace._id);

  const facts: [string, string][] = [
    ["Stage", STAGES[workspace.stage]],
    ["Location", [workspace.city, workspace.country].filter(Boolean).join(", ")],
    ["Money available", workspace.budgetCents == null ? "" : formatMoney(workspace.budgetCents, workspace.currency)],
    ["Industry", workspace.industry],
    ["Customers", workspace.targetCustomers],
    ["Goals", workspace.goals],
    ["Limits", workspace.constraints],
  ];
  const missing = facts.filter(([, value]) => !value).map(([label]) => label.toLowerCase());

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_18rem]">
      <section>
        <h2 className="text-lg font-semibold">The idea</h2>
        <p className="mt-2 leading-relaxed break-words whitespace-pre-line">{workspace.idea}</p>
        <dl className="mt-6 divide-y border-y">
          {facts
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words whitespace-pre-line">{value}</dd>
              </div>
            ))}
        </dl>
        {missing.length > 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Not filled in yet: {missing.join(", ")}.{" "}
            <Link href={`/w/${workspace.id}/profile`} className="text-primary underline">
              Complete the profile
            </Link>
          </p>
        )}
      </section>
      <section>
        <h2 className="text-lg font-semibold">Recent changes</h2>
        <ul className="mt-2 space-y-3 text-sm">
          {actions.map((entry) => (
            <li key={entry.id}>
              {entry.action}
              <span className="block text-muted-foreground">
                {entry.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
