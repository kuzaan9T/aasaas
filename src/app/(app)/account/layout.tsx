import { AppFrame } from "@/components/app-frame";
import { Tabs } from "@/components/tabs";

const SETTINGS: [string, string][] = [
  ["/account", "Profile"],
  ["/account/preferences", "AI preferences"],
  ["/account/notifications", "Notifications"],
  ["/account/appearance", "Appearance"],
  ["/account/security", "Security"],
  ["/account/usage", "Usage"],
];

/** Settings, memory, library and help. The sidebar keeps the business that was open last. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppFrame workspaceId="last">
      <Tabs label="Settings" items={SETTINGS} />
      {children}
    </AppFrame>
  );
}
