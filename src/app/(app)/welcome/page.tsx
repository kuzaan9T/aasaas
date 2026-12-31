import type { Metadata } from "next";
import { getFounder } from "@/lib/founder";
import { TIME_ZONES } from "@/lib/founder-schema";
import { requireUserPage } from "@/lib/session";
import { Welcome } from "./welcome";

export const metadata: Metadata = { title: "Welcome" };

/** Opens once, after registering. Nothing here is required, and all of it can be changed under Account. */
export default async function WelcomePage() {
  const user = await requireUserPage();
  const { profile, preferences } = await getFounder(user.id);
  return <Welcome name={user.name} profile={profile} preferences={preferences} timeZones={TIME_ZONES} />;
}
