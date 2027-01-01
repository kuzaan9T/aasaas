import type { Metadata } from "next";
import { Prose } from "@/components/prose";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Aasaas collects, uses, shares, protects and deletes your information.",
};

export default function PrivacyPage() {
  return (
    <Prose
      title="Privacy Policy"
      updated="31 December 2026"
      sections={[
        [
          "Overview",
          ["This policy explains what information Aasaas collects, how it is used, which service providers receive it and how you can delete it. It applies to aasaas.org."],
        ],
        [
          "Information We Collect",
          [
            "Account information: your name, your email address and a securely hashed version of your password. If you use Google to log in, we also receive your profile picture address and store encrypted Google access tokens.",
            "Optional profile information: a profile photo, your country, city, profession, short biography, time zone and preferred currency. Photos are resized, and hidden data such as the location is removed.",
            "AI preferences: if you fill them in, your business experience, risk tolerance, available capital and time, skills, resources, goals and instructions for the AI team.",
            "Business information: the ideas, answers, figures, saved simulations, notes, questions and decisions you enter. When you upload a document, we store its name and the extracted text, not the original file.",
            "Generated content: the reports, debates, tasks and risks prepared for your business, the web sources found for them, and a record of activity and AI costs.",
            "Conversations and memory: the questions you ask an AI specialist, its answers, and short notes that you ask your AI team to remember. A note suggested by an AI specialist is used only after you confirm it.",
            "Notifications: short messages about events in your account, which are removed after 90 days, and your choice of what to receive by email.",
            "Two-step login: if you switch it on, the encrypted secret shared with your authenticator app and your encrypted backup codes.",
            "Security information: the IP address and browser type of each login session, and temporary records used to limit repeated login attempts.",
            "Ideas entered on the home page remain in your browser until you save them as a business. The stored draft is automatically removed upon submission or after seven days.",
            "A business form that you have not finished remains in your browser tab until you save it, log out or close the tab.",
          ],
        ],
        [
          "How We Use Information",
          [
            "We use your information to provide your account, prepare the plans and advice you request, send account emails, enforce usage limits and protect the service.",
            "We do not sell your information, show advertising or use visitor tracking.",
          ],
        ],
        [
          "AI Processing",
          [
            "AI processing begins only when you start it, for example by creating a plan, opening a Boardroom session, uploading a document or adding information to an existing plan or asking a question in a conversation. The information relevant to that task is then sent to our AI provider. This can include your business profile, answers, figures, notes, decisions, earlier reports and document text.",
            "If you saved AI preferences, they are sent together with your profession and short biography, so that the advice fits you. Confirmed memories and your instructions for each AI specialist are sent in the same way. A memory about one business is never used for another. You can switch off preferences and memories at any time, and change or delete each of them. Your name, email address, photo, country and city from your profile are not added to these requests.",
            "Please do not enter personal information about other people, such as phone numbers or identity documents.",
          ],
        ],
        [
          "Third-Party Service Providers",
          [
            "OpenAI processes business information to generate reports and advice. We instruct OpenAI not to store the responses for later retrieval. OpenAI may retain requests for a limited period to detect abuse, under its own terms.",
            "Tavily processes web search queries. These are written by AI and may mention your type of business and location.",
            "Resend processes your email address to deliver account emails, such as confirmations and password resets, and the notifications you chose to receive by email.",
            "Google provides the optional \"Continue with Google\" login. Google learns that you use Aasaas and shares your name, email address and profile picture address with us. We do not request access to your Gmail, contacts or files.",
            "Contabo provides the server on which Aasaas and its database run.",
            "These providers may process information in countries other than your own.",
          ],
        ],
        [
          "Cookies and Browser Storage",
          ["Aasaas uses only the cookies required to log you in and keep your session secure. This includes a cookie that remembers a device for 30 days if you choose this during two-step login. Three more cookies remember how you use the pages: light or dark colours, a small or wide sidebar, and the business you opened last. Browser storage keeps the home page draft described above, and a question you typed but did not send, until you send it, log out or close the tab. None of this is used for advertising or tracking."],
        ],
        [
          "Security",
          [
            "Connections to Aasaas are encrypted with HTTPS. Passwords are hashed, access to each business is limited to the account that owns it, and the database is not accessible from the public internet.",
            "No online service can guarantee complete security. Use a password that you do not use elsewhere.",
          ],
        ],
        [
          "Data Retention and Deletion",
          [
            "We keep your information until you delete it. You can delete a business from its profile page, or your account and all of its businesses under Security & privacy. There you can also download your data. You can delete single conversations and memories at any time. Deleting a conversation keeps the memories you confirmed. Deletion is permanent.",
            "Deleted information can remain in database backups for up to 16 days. Limited technical records, such as daily usage counters and login protection records, can remain after an account is deleted. They do not contain business information.",
          ],
        ],
        [
          "Changes to This Policy",
          ["We may update this policy as Aasaas develops. The date at the top of this page shows the latest revision."],
        ],
      ]}
    />
  );
}
