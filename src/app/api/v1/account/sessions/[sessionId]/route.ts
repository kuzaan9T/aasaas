import { headers } from "next/headers";
import { apiRoute } from "@/lib/api";
import { getAuth } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { listDevices } from "@/lib/session";

/** Logs out one device. The browser only knows the id, never the secret token of another session. */
export const DELETE = apiRoute<{ sessionId: string }>(async ({ params, user }) => {
  const session = (await listDevices(user.id)).find((s) => s.id === params.sessionId);
  if (!session) throw new AppError(404, "This device is already logged out.");
  await getAuth().api.revokeSession({ headers: await headers(), body: { token: session.token } });
  return new Response(null, { status: 204 });
});
