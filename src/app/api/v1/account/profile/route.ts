import { apiRoute, readBody } from "@/lib/api";
import { saveFounder } from "@/lib/founder";
import { profileSchema } from "@/lib/founder-schema";

export const PUT = apiRoute(async ({ request, user }) => {
  await saveFounder(user.id, { profile: await readBody(request, profileSchema) });
  return Response.json({ ok: true });
});
