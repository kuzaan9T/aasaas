import { apiRoute, readBody } from "@/lib/api";
import { saveFounder } from "@/lib/founder";
import { NO_PREFERENCES, preferencesSchema } from "@/lib/founder-schema";

/** Saves preferences. It starts no AI work and changes no plan. */
export const PUT = apiRoute(async ({ request, user }) => {
  await saveFounder(user.id, { preferences: await readBody(request, preferencesSchema) });
  return Response.json({ ok: true });
});

export const DELETE = apiRoute(async ({ user }) => {
  await saveFounder(user.id, { preferences: NO_PREFERENCES });
  return new Response(null, { status: 204 });
});
