import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { deleteWorkspacesOwnedBy } from "./workspaces";
import { sendEmail } from "./email";
import { getEnv, getGoogleKeys, isRegistrationOpen } from "./env";

function createAuth() {
  const env = getEnv();
  const google = getGoogleKeys();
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
          `We received a request to reset the password for your Aasaas account.\n\nChoose a new password:\n${url}\n\nThis link expires in 1 hour. If you did not request a password reset, you can ignore this email. Your password will not change.\n\nAasaas`,
        ),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) =>
        sendInBackground(
          user.email,
          "Confirm your email address for Aasaas",
          `Welcome to Aasaas.\n\nConfirm your email address to activate your account:\n${url}\n\nThis link expires in 1 hour. If you did not create an account, you can ignore this email.\n\nAasaas`,
        ),
    },
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    onAPIError: { errorURL: `${env.APP_URL}/login` }, // our own page explains a failed Google login
    account: {
      encryptOAuthTokens: true,
      // Google can open an existing account only when both sides have confirmed the
      // email. Otherwise someone could register your address first and wait for you.
      accountLinking: { enabled: true, requireLocalEmailVerified: true },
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
