import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { deleteWorkspacesOwnedBy } from "./workspaces";
import { sendEmail } from "./email";
import { getEnv, isRegistrationOpen } from "./env";

function createAuth() {
  const env = getEnv();
  const db = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).db();

  // Sending runs in the background. Waiting for it would make the response
  // slower for real accounts, which would reveal which emails are registered.
  const sendInBackground = (to: string, subject: string, text: string) => {
    sendEmail({ to, subject, text }).catch((error) => console.error("[email]", error.message));
    return Promise.resolve();
  };

  return betterAuth({
    appName: "Aasaas",
    baseURL: env.APP_URL,
    secret: env.BETTER_AUTH_SECRET,
    // MongoDB runs as a single server without a replica set, so the adapter is
    // used without transactions (it needs `client` only for those).
    database: mongodbAdapter(db),
    emailAndPassword: {
      enabled: true,
      disableSignUp: !isRegistrationOpen(),
      minPasswordLength: 10,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        sendInBackground(
          user.email,
          "Reset your Aasaas password",
          `Open this link to choose a new password:\n\n${url}\n\nIt expires in 1 hour. If you did not ask for this, you can ignore this email.`,
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) =>
        sendInBackground(
          user.email,
          "Confirm your email for Aasaas",
          `Welcome to Aasaas. Open this link to confirm your email address:\n\n${url}\n\nIt expires in 1 hour.`,
        ),
    },
    user: {
      deleteUser: {
        enabled: true,
        beforeDelete: (user) => deleteWorkspacesOwnedBy(user.id),
      },
    },
    // Stored in the database so that limits survive a restart.
    rateLimit: { enabled: env.NODE_ENV === "production", storage: "database" },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use, so `next build` needs no database. */
export function getAuth() {
  return (instance ??= createAuth());
}
