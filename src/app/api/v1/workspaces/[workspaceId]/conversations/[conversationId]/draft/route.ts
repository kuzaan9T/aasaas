import { requireId, workspaceRoute } from "@/lib/api";
import { readDraft } from "@/lib/conversations";

/** The answer that is being written. The business was already checked, and the query stays inside it. */
export const GET = workspaceRoute<{ workspaceId: string; conversationId: string }>(async ({ params, workspace }) =>
  Response.json({ draft: await readDraft(workspace._id, requireId(params.conversationId)) }),
);
