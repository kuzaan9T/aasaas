import { redirect } from "next/navigation";

/** Keeps old links and bookmarks working. */
export default function SettingsPage() {
  redirect("/account");
}
