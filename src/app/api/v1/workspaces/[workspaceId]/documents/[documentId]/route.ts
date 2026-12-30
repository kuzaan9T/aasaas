import { requireId, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { logAction } from "@/lib/workspaces";
import { DocumentModel } from "@/models/document";

export const DELETE = workspaceRoute<{ workspaceId: string; documentId: string }>(async ({ user, params, workspace }) => {
  const document = await DocumentModel.findOneAndDelete({ _id: requireId(params.documentId), workspaceId: workspace._id });
  if (!document) throw new AppError(404, "This document was not found.");
  await logAction(workspace._id, user.id, "Deleted a document", document.name);
  return new Response(null, { status: 204 });
});
