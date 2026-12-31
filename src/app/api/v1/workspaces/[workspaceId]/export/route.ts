import { workspaceRoute } from "@/lib/api";
import { exportWorkspace } from "@/lib/export";
import { fileName } from "@/lib/library";

/** One business as a file that other programs can read. */
export const GET = workspaceRoute(async ({ workspace }) => {
  const data = { exportedAt: new Date(), ...(await exportWorkspace(workspace)) };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${fileName(workspace.name, "json")}"`, "Cache-Control": "no-store" },
  });
});
