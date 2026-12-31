import { workspaceRoute } from "@/lib/api";
import { fileName, loadItem, toHtml } from "@/lib/library";

type Params = { workspaceId: string; kind: string; itemId: string };

/** Downloads one item. It is always saved as a file and never opened as a page of this website. */
export const GET = workspaceRoute<Params>(async ({ params, workspace }) => {
  const item = await loadItem(workspace, params.kind, params.itemId);
  return new Response(toHtml(item), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": `attachment; filename="${fileName(item.title, "html")}"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
});
