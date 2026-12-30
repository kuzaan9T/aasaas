import type { Metadata } from "next";
import Link from "next/link";
import type { Extraction } from "@/agents/agents";
import { ConfirmDeleteItem } from "@/components/confirm-delete-item";
import { RunProgress } from "@/components/run-progress";
import { INFORMATION_KINDS } from "@/lib/information-schema";
import { loadWorkspace } from "@/lib/load-workspace";
import { formatMoney } from "@/lib/money";
import { formatDate } from "@/lib/source-links";
import { DocumentModel } from "@/models/document";
import { KnowledgeModel } from "@/models/knowledge";
import { ReportModel } from "@/models/report";
import { RunModel } from "@/models/run";
import { InformationForm } from "./information-form";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "New information" };

type Props = { params: Promise<{ workspaceId: string }>; searchParams: Promise<{ document?: string }> };

export default async function UpdatesPage({ params, searchParams }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const filter = { workspaceId: workspace._id };
  const [documents, knowledge, reading, waiting, hasPlan] = await Promise.all([
    DocumentModel.find(filter).select("-text").sort({ createdAt: -1 }),
    KnowledgeModel.find(filter).sort({ createdAt: -1 }).limit(50).lean(),
    RunModel.findOne({ ...filter, kind: "document" }).sort({ createdAt: -1 }),
    RunModel.exists({ ...filter, kind: "update", status: { $in: ["queued", "running", "awaiting_approval"] } }),
    ReportModel.exists({ ...filter, status: "approved" }),
  ]);
  const base = `/w/${workspace.id}`;
  const chosenId = (await searchParams).document;
  const chosen = documents.find((d) => d.id === chosenId && d.extracted && !d.confirmedAt);
  const extracted = chosen?.extracted as Extraction | undefined;
  const isReading = reading && !["completed", "cancelled"].includes(reading.status);

  return (
    <div className="max-w-3xl space-y-12">
      <section>
        <h2 className="text-lg font-semibold">What did you learn?</h2>
        <p className="mt-1 text-muted-foreground">
          {hasPlan
            ? "Add a real price, an expense or something customers told you. Only the affected parts of your plan are written again, and you approve the result."
            : "Add a real price, an expense or something customers told you. The team will use it when you start planning."}
        </p>
        {waiting ? (
          <p className="mt-4 rounded-md border bg-card p-5">
            An update of your plan is already open.{" "}
            <Link href={`${base}/plan`} className="font-medium text-primary underline">Finish it first</Link>
          </p>
        ) : (
          <InformationForm
            key={chosen?.id ?? "new"}
            workspaceId={workspace.id}
            currency={workspace.currency}
            document={chosen && extracted ? { id: chosen.id, name: chosen.name, extracted } : undefined}
          />
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Documents</h2>
        <p className="mt-1 text-muted-foreground">
          Upload a quotation or notes. The AI fills in the form above and you check it. Only the text is kept, not the file.
        </p>
        {isReading ? <div className="mt-4"><RunProgress run={reading} /></div> : <UploadForm workspaceId={workspace.id} />}
        {documents.length > 0 && (
          <ul className="mt-6 divide-y rounded-md border bg-card">
            {documents.map((document) => (
              <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium break-words">{document.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(document.createdAt)},{" "}
                    {document.confirmedAt ? "used" : document.extracted ? "ready to check" : "not read yet"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {document.extracted && !document.confirmedAt && (
                    <Link href={`${base}/updates?document=${document.id}`} className="font-medium text-primary underline">Check and use</Link>
                  )}
                  <ConfirmDeleteItem
                    url={`/api/v1/workspaces/${workspace.id}/documents/${document.id}`}
                    title="Delete this document?"
                    description="Its text is removed. Information you already confirmed from it stays in your plan."
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {knowledge.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">What you added</h2>
          <ul className="mt-3 divide-y border-y">
            {knowledge.map((item) => (
              <li key={String(item._id)} className="py-3">
                <p className="font-medium break-words">{item.title}</p>
                <p className="text-sm text-muted-foreground">{INFORMATION_KINDS[item.kind]}, {formatDate(item.createdAt)}</p>
                {item.details && <p className="mt-1 break-words whitespace-pre-line">{item.details}</p>}
                {item.costs.map((cost, i) => <p key={i} className="mt-1">{cost.label}: {formatMoney(cost.amountCents, workspace.currency)}</p>)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
