import type { Metadata } from "next";
import { Prose } from "@/components/prose";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Prose
      title="Privacy"
      updated="30 December 2026"
      sections={[
        [
          "What we store",
          [
            "Your name, email address, a protected form of your password that cannot be read back, and the business information you enter. For security we also store the IP address and browser type of each login session.",
            "One cookie keeps you logged in. There is no advertising or visitor tracking.",
          ],
        ],
        [
          "Who receives data",
          [
            "Resend receives your email address in order to deliver confirmation and password emails.",
            "The AI features are not active yet. When they are, OpenAI will receive the business information needed for each task, and Tavily will receive web search terms. This page will be updated first.",
            "We do not sell your data.",
          ],
        ],
        [
          "Keeping and deleting",
          [
            "Your data is kept until you delete it. Deleting a business removes everything recorded for it. Deleting your account in Settings removes the account and all of its businesses.",
            "Deleted data can remain in database backups for up to 14 days.",
          ],
        ],
      ]}
    />
  );
}
