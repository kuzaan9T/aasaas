import { notFound } from "next/navigation";
import { cache } from "react";
import { AppError } from "./errors";
import { requireUserPage } from "./session";
import { requireWorkspace } from "./workspaces";

/** For pages: the workspace in the URL, or the "not found" page. Read once per request. */
export const loadWorkspace = cache(async (workspaceId: string) => {
  const user = await requireUserPage();
  try {
    return await requireWorkspace(workspaceId, user.id);
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }
});
