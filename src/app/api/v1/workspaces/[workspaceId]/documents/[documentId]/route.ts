import { z } from "zod";
import { readBody, requireId, workspaceRoute } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { logAction } from "@/lib/workspaces";
import { DocumentModel } from "@/models/document";

type Params = { workspaceId: string; documentId: string };

export const PUT = workspaceRoute<Params>(async ({ request, params, workspace }) => {
  const { title } = await readBody(request, z.object({ title: z.string().trim().min(2, "Enter a name").max(120, "Use at most 120 characters") }));
  const saved = await DocumentModel.updateOne({ _id: requireId(params.documentId), workspaceId: workspace._id }, { $set: { name: title } });
  if (saved.matchedCount === 0) throw new AppError(404, "This document was not found.");
  return Response.json({ id: params.documentId });
});

export const DELETE = workspaceRoute<Params>(async ({ user, params, workspace }) => {
  const document = await DocumentModel.findOneAndDelete({ _id: requireId(params.documentId), workspaceId: workspace._id });
  if (!document) throw new AppError(404, "This document was not found.");
  await logAction(workspace._id, user.id, "Deleted a document", document.name);
  return new Response(null, { status: 204 });
});
