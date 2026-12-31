import { apiRoute, readBody } from "@/lib/api";
import { saveFounder } from "@/lib/founder";
import { themeSchema } from "@/lib/founder-schema";

export const PUT = apiRoute(async ({ request, user }) => {
  await saveFounder(user.id, await readBody(request, themeSchema));
  return Response.json({ ok: true });
});
