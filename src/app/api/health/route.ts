import { connectDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Used by Docker to check that the app is running and can reach its database. */
export async function GET() {
  try {
    const { connection } = await connectDb();
    await connection.db?.admin().ping();
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "database unavailable" }, { status: 503 });
  }
}
