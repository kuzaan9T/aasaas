import { apiRoute } from "@/lib/api";
import { connectDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { MAX_PHOTO_BYTES, preparePhoto, saveFounder } from "@/lib/founder";
import { FounderModel } from "@/models/founder";

/** Each user can open only their own photo. */
export const GET = apiRoute(async ({ user }) => {
  await connectDb();
  const founder = await FounderModel.findOne({ userId: user.id }).select("photo");
  if (!founder?.photo) throw new AppError(404, "There is no photo.");
  return new Response(new Uint8Array(founder.photo), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" } });
});

export const POST = apiRoute(async ({ request, user }) => {
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_PHOTO_BYTES + 10_000) throw new AppError(413, "The photo is larger than 5 MB.");
  const file = (await request.formData().catch(() => null))?.get("photo");
  if (!(file instanceof File) || file.size === 0) throw new AppError(422, "Choose a photo first.");
  if (file.size > MAX_PHOTO_BYTES) throw new AppError(413, "The photo is larger than 5 MB.");
  await saveFounder(user.id, { photo: await preparePhoto(Buffer.from(await file.arrayBuffer())) });
  return Response.json({ ok: true });
});

export const DELETE = apiRoute(async ({ user }) => {
  await saveFounder(user.id, { photo: null });
  return new Response(null, { status: 204 });
});
