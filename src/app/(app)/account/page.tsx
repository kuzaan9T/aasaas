import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { getFounder } from "@/lib/founder";
import { TIME_ZONES } from "@/lib/founder-schema";
import { requireUserPage } from "@/lib/session";
import { NameForm, PhotoForm, ProfileForm } from "./profile-forms";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const user = await requireUserPage();
  const { profile, photoUrl } = await getFounder(user.id);
  return (
    <div className="max-w-xl space-y-12">
      <PageTitle title="Your profile">Only you can see this page. Everything except your name is optional.</PageTitle>
      <PhotoForm name={user.name} photoUrl={photoUrl} />
      <NameForm name={user.name} />
      <ProfileForm initial={profile} timeZones={TIME_ZONES} />
    </div>
  );
}
