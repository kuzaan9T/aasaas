import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { emailHtml } from "./email-html";
import { getEnv } from "./env";

type Email = { to: string; subject: string; text: string };

/**
 * Sends through Resend. Without an API key, in development
 * only, the message is written to .mail/ so its link can still be opened.
 */
export async function sendEmail(email: Email) {
  const env = getEnv();
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
    const folder = path.join(process.cwd(), ".mail");
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, `${Date.now()}.json`), JSON.stringify(email, null, 2));
    console.info(`[development email] ${email.subject}: see the .mail folder`);
    return;
  }
  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({ from: env.EMAIL_FROM, ...email, html: emailHtml(email.text, env.APP_URL) });
  if (error) throw new Error(`Email could not be sent: ${error.name}`);
}
