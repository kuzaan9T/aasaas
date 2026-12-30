import { isValidObjectId } from "mongoose";
import { z } from "zod";
import type { WorkspaceDoc } from "@/models/workspace";
import { AppError } from "./errors";
import { getEnv } from "./env";
import { getUser } from "./session";
import { requireWorkspace } from "./workspaces";

type User = NonNullable<Awaited<ReturnType<typeof getUser>>>;
type Context<P> = { params: Promise<P> };

/**
 * Wraps every /api/v1 route: checks the origin and the login, and turns errors
 * into JSON. Unexpected errors are logged and hidden from the user.
 */
export function apiRoute<P = Record<string, never>>(
  handler: (input: { request: Request; user: User; params: P }) => Promise<Response>,
) {
  return async (request: Request, context: Context<P>) => {
    try {
      assertSameOrigin(request);
      const user = await getUser();
      if (!user) throw new AppError(401, "Please log in to continue.");
      return await handler({ request, user, params: await context.params });
    } catch (error) {
      if (error instanceof AppError) {
        return Response.json({ error: error.message, fields: error.fields }, { status: error.status });
      }
      console.error("[api]", request.method, new URL(request.url).pathname, error);
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

/** CSRF protection: another website cannot change data using a visitor's login cookie. */
export function assertSameOrigin(request: Request) {
  if (request.method === "GET") return;
  if (request.headers.get("origin") !== new URL(getEnv().APP_URL).origin) {
    throw new AppError(403, "This request came from an unexpected website.");
  }
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  const body: unknown = await request.json().catch(() => {
    throw new AppError(400, "The request was not valid JSON.");
  });
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(422, "Please check the highlighted fields.", z.flattenError(result.error).fieldErrors);
  }
  return result.data;
}

/** For routes under /workspaces/[workspaceId]: also checks that the business belongs to the user. */
export function workspaceRoute<P extends { workspaceId: string }>(
  handler: (input: { request: Request; user: User; params: P; workspace: WorkspaceDoc }) => Promise<Response>,
) {
  return apiRoute<P>(async (input) =>
    handler({ ...input, workspace: await requireWorkspace(input.params.workspaceId, input.user.id) }),
  );
}

/** Finds a record by id inside one business, or answers "not found". */
export function requireId(id: string) {
  if (!isValidObjectId(id)) throw new AppError(404, "This was not found.");
  return id;
}
