import type { Metadata } from "next";
import { getFounder } from "@/lib/founder";
import { TIME_ZONES } from "@/lib/founder-schema";
import { requireUserPage } from "@/lib/session";
import { Welcome } from "./welcome";

export const metadata: Metadata = { title: "About you" };

/** Optional questions, opened from the overview. All of it can be changed under Settings. */
export default async function WelcomePage() {
  const user = await requireUserPage();
  const { profile, preferences } = await getFounder(user.id);
  return <Welcome profile={profile} preferences={preferences} timeZones={TIME_ZONES} />;
}
