import { connectDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Used by Docker and by each deployment. The version proves that the new release is the one answering. */
export async function GET() {
  try {
    const { connection } = await connectDb();
    await connection.db?.admin().ping();
    return Response.json({ status: "ok", version: process.env.APP_VERSION });
  } catch {
    return Response.json({ status: "database unavailable" }, { status: 503 });
  }
}
