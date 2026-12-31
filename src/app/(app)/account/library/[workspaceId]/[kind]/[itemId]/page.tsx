import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/page-title";
import { Button } from "@/components/ui/button";
import { AppError } from "@/lib/errors";
import { LIBRARY_KINDS, type LibraryKind, filledParts, loadItem } from "@/lib/library";
import { loadWorkspace } from "@/lib/load-workspace";
import { ItemActions } from "./item-actions";

export const metadata: Metadata = { title: "Library item" };

type Props = { params: Promise<{ workspaceId: string; kind: string; itemId: string }> };

export default async function LibraryItemPage({ params }: Props) {
  const { workspaceId, kind, itemId } = await params;
  const workspace = await loadWorkspace(workspaceId);
  const item = await loadItem(workspace, kind, itemId).catch((error) => {
    if (error instanceof AppError) notFound();
    throw error;
  });
  const api = `/api/v1/workspaces/${workspace.id}`;
  const base = `/w/${workspace.id}`;
  const origin = { plan: `${base}/plan`, report: `${base}/plan?report=${itemId}`, decision: `${base}/history`, information: `${base}/updates`, document: `${base}/updates`, conversation: `${base}/conversations/${itemId}` }[kind as LibraryKind];
  // Plans, reports and decisions are the record of the business. They stay as they were.
  const editable = kind === "conversation" ? `${api}/conversations/${itemId}` : kind === "document" ? `${api}/documents/${itemId}` : null;
  return (
    <article className="max-w-3xl">
      <Link href="/account/library" className="mb-4 inline-block text-sm font-medium text-primary underline">My library</Link>
      <p className="font-medium text-brand-ink">{LIBRARY_KINDS[kind as LibraryKind]}</p>
      <PageTitle title={item.title}>{item.about.join(". ")}.</PageTitle>
      <div className="-mt-4 mb-10 space-y-4">
        <div className="flex flex-wrap gap-3">
          <Button asChild><a href={`${api}/library/${kind}/${itemId}`} download>Download</a></Button>
          <Button asChild variant="outline"><Link href={origin}>Open in {workspace.name}</Link></Button>
        </div>
        <p className="text-sm text-muted-foreground">The download opens in any browser or in Word, where you can print it or save it as a PDF.</p>
        {editable && !workspace.archivedAt && <ItemActions url={editable} name={item.title} what={kind === "document" ? "document" : "conversation"} />}
      </div>
      <div className="space-y-8 border-t pt-8">
        {filledParts(item).map((part, i) => (
          <section key={i}>
            <h3 className="text-lg font-semibold break-words">{part.heading}</h3>
            <div className="mt-2 space-y-3 leading-relaxed">{part.lines.map((line, j) => <p key={j} className="break-words whitespace-pre-line">{line}</p>)}</div>
          </section>
        ))}
      </div>
    </article>
  );
}
