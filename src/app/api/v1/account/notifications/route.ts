import { z } from "zod";
import { apiRoute, readBody, requireId } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { saveFounder } from "@/lib/founder";
import { notificationSettingsSchema } from "@/lib/notification-types";
import { markRead } from "@/lib/notifications";

/** Marks one notification as read, or all of them without an id. */
export const POST = apiRoute(async ({ request, user }) => {
  const { id } = await readBody(request, z.object({ id: z.string().optional() }));
  await connectDb();
  await markRead(user.id, id === undefined ? undefined : requireId(id));
  return Response.json({ ok: true });
});

export const PUT = apiRoute(async ({ request, user }) => {
  await saveFounder(user.id, { notifications: await readBody(request, notificationSettingsSchema) });
  return Response.json({ ok: true });
});
