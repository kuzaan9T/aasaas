import type { Metadata } from "next";
import Link from "next/link";
import { Disclosure } from "@/components/disclosure";
import { PageTitle } from "@/components/page-title";
import { MESSAGES_PER_DAY } from "@/lib/budget";
import { getEnv } from "@/lib/env";
import { requireUserPage } from "@/lib/session";

export const metadata: Metadata = { title: "Help" };

const To = ({ href, children }: { href: string; children: string }) => <Link href={href} className="font-medium text-primary underline">{children}</Link>;

const topics = (jobs: number): [string, [string, React.ReactNode][]][] => [
  ["Getting started", [
    ["Is there a short introduction?", <><To href="/#film">Watch the film</To>. It follows one laundry business from the first idea to the first tasks in two and a half minutes.</>],
    ["How do I create a business plan?", <>Add your idea under <To href="/workspaces">Your businesses</To>, open Business Plan and choose Start planning. The team first asks for important information that is missing. Research begins after that and usually takes about two minutes. You can close the page and come back.</>],
    ["What do the seven AI specialists do?", <>Six of them each study one side of your business: the market, the business model, daily operations, finances, marketing and weaknesses. The Project Manager combines their work into one plan. Meet them under <To href="/account/team">Your AI team</To>.</>],
    ["What is the Boardroom?", <>Ask one difficult question, such as whether to buy a machine now. Two or three advisers answer independently and respond to each other, and the Critic examines their reasoning. You read the recommendation and decide.</>],
    ["How do I ask one specialist a question?", <>Type it on the Overview or under AI Assistant, and choose who should answer. You can also choose Ask more beside a report. The specialist knows the approved plan of that business.</>],
  ]],
  ["Understanding the results", [
    ["Can I rely on the advice?", <>Treat it as careful preparation, not as a fact or a promise. AI can be wrong. Every statement shows where it comes from: a web source you can open, information from you, a calculation, or an unverified assumption. Check the assumptions before you spend money.</>],
    ["Who calculates the finances?", <>The program calculates profit, break-even and cash flow from the figures you see under Finances. The AI does not do this arithmetic. You can change every figure there.</>],
    ["Can the AI change my plan by itself?", <>No. New plans, debates and changes to figures wait for your decision. Nothing replaces an approved plan until you approve the new one.</>],
  ]],
  ["Solving problems", [
    ["My plan or debate stopped", <>Open it and choose Try again. Finished work is kept, so only the missing part runs again.</>],
    ["I reached a limit", <>You can start {jobs} AI requests and ask {MESSAGES_PER_DAY} questions per day. All users together also share a daily and a monthly budget. A new day begins at midnight UTC. Your numbers are under <To href="/account/usage">Usage</To>.</>],
    ["I did not receive an email", <>Look in your spam folder first. For a new confirmation link, log in with your email and password. For a new password link, use Forgot your password on the login page. Links expire after one hour.</>],
    ["My document was not accepted", <>Upload a PDF, TXT or CSV file of at most 5 MB. A scan or photo contains no readable text, so enter that information in the form instead.</>],
  ]],
  ["Account and privacy", [
    ["Who can see my businesses?", <>Only your account can open them in Aasaas. The information needed for a task is sent to our AI provider when you start it. The <To href="/privacy">Privacy Policy</To> explains this in full.</>],
    ["How do I protect my account?", <>Use a password that you use nowhere else and switch on two-step login under <To href="/account/security">Security</To>. There you can also log out other devices.</>],
    ["I lost the phone with my authenticator app", <>Log in with your password and choose Use a backup code. Then switch two-step login off and set it up again with your new phone.</>],
    ["How do I download or delete my data?", <>Both are under <To href="/account/security">Security</To>. To pause one business without losing it, archive it under <To href="/workspaces">Your businesses</To>.</>],
  ]],
];

export default async function HelpPage() {
  await requireUserPage();
  return (
    <div className="max-w-2xl">
      <PageTitle title="Help">Answers to common questions about Aasaas.</PageTitle>
      <div className="space-y-10">
        {topics(getEnv().AI_RUNS_PER_USER_PER_DAY).map(([title, questions]) => (
          <section key={title}>
            <h2 className="mb-3 text-xl font-semibold">{title}</h2>
            <div className="divide-y border-y">
              {questions.map(([question, answer]) => (
                <Disclosure key={question} summary={question} className="py-1.5">
                  <p className="pb-3 pl-6 leading-relaxed">{answer}</p>
                </Disclosure>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-10 text-muted-foreground">You can also look at a finished example in <To href="/demo">the demo</To> or read the <To href="/terms">Terms of Service</To>.</p>
    </div>
  );
}
