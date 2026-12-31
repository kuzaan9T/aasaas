import type { Metadata } from "next";
import { Prose } from "@/components/prose";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Prose
      title="Privacy"
      updated="31 December 2026"
      sections={[
        [
          "What we store",
          [
            "Your name, email address, a protected form of your password that cannot be read back, and the business information you enter. From an uploaded document we keep only the text, not the file. For security we also store the IP address and browser type of each login session.",
            "An idea you write on the home page stays in your own browser. We receive it only when you save it as a business. Your browser forgets it then, or after seven days.",
            "One cookie keeps you logged in. There is no advertising or visitor tracking.",
          ],
        ],
        [
          "Who receives data",
          [
            "If you choose \"Continue with Google\", Google learns that you use Aasaas and gives us your name, email address and profile picture address. We do not get access to your Gmail, contacts or files.",
            "Resend receives your email address in order to deliver confirmation and password emails.",
            "When you start a plan, a Boardroom session or a document, OpenAI receives the business information that task needs, including your notes and the text of the document. We ask OpenAI not to store the answers. OpenAI may keep requests for a limited time to detect abuse, under its own terms.",
            "Tavily receives web search terms. The AI writes them, so they can mention your type of business and city.",
            "Do not enter other people's private information, such as phone numbers or identity documents.",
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
