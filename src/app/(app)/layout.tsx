import { Messages } from "@/components/messages";
import { SaveTimeZone } from "@/components/save-time-zone";
import { SessionEnded } from "@/components/session-ended";
import { getFounder } from "@/lib/founder";
import { requireUserPage } from "@/lib/session";

/** Every page after login. Each area puts its page inside <AppFrame>, which draws the sidebar. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUserPage();
  const { theme, profile } = await getFounder(user.id);
  return (
    <div data-theme={theme}>
      {children}
      <SessionEnded userId={user.id} />
      {!profile.timeZone && <SaveTimeZone profile={profile} />}
      <Messages />
    </div>
  );
}
