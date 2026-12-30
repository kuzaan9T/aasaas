import { startDocumentReading } from "@/engine/workflows";
import { workspaceRoute } from "@/lib/api";
import { saveDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { logAction } from "@/lib/workspaces";

const MAX_REQUEST_BYTES = 6 * 1024 * 1024;

export const POST = workspaceRoute(async ({ request, user, workspace }) => {
  // Refuse a huge upload before reading it into memory.
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_REQUEST_BYTES) {
    throw new AppError(413, "The file is larger than 5 MB.");
  }
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new AppError(422, "Choose a file first.");
  const document = await saveDocument(workspace._id, file);
  try {
    await startDocumentReading(workspace, user.id, document.id);
  } catch (error) {
    await document.deleteOne(); // nothing will read it, so do not leave it behind
    throw error;
  }
  await logAction(workspace._id, user.id, "Uploaded a document", document.name);
  return Response.json({ id: document.id }, { status: 201 });
});
