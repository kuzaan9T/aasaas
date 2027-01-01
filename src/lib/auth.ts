import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { twoFactor } from "better-auth/plugins/two-factor";
import { MongoClient } from "mongodb";
import { connectDb } from "./db";
import { describeDevice } from "./device";
import { deleteFounder } from "./founder";
import { notify } from "./notifications";
import { listDevices } from "./session";
import { deleteWorkspacesOwnedBy } from "./workspaces";
import { sendEmail } from "./email";
import { getEnv, getGoogleKeys, isRegistrationOpen } from "./env";

/** Tells the user about a login from a browser that no other open session uses. */
async function announceLogin({ id, userId, userAgent }: { id: string; userId: string; userAgent?: string | null }, path?: string) {
  if (path === "/sign-in/email") {
    // With two-step login the password alone opens a session that is closed at once. The login comes with the code.
    const user = await (await getAuth().$context).internalAdapter.findUserById(userId);
    if (user && "twoFactorEnabled" in user && user.twoFactorEnabled) return;
  }
  await connectDb();
  const others = (await listDevices(userId)).filter((s) => s.id !== id);
  const device = describeDevice(userAgent);
  if (others.length === 0 || others.some((s) => describeDevice(s.userAgent) === device)) return;
  await notify({ userId, key: `login:${id}`, type: "security", title: "New login to your account", body: `${device}. If this was not you, log out that device and change your password.`, href: "/account/security" });
}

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
          `Welcome to Aasaas. Your account is almost ready.\n\nConfirm your email address:\n${url}\n\nThis link expires in 1 hour. If you did not create an account, you can ignore this email.\n\nAasaas`,
        ),
    },
    // The secret and the backup codes are stored encrypted. Five wrong codes end a login, ten lock the second step for 15 minutes.
    plugins: [twoFactor({ issuer: "Aasaas" })],
    socialProviders: google ? { google: { ...google, prompt: "select_account" } } : {},
    onAPIError: { errorURL: `${env.APP_URL}/login` }, // our own page explains a failed Google login
    account: {
      encryptOAuthTokens: true,
      // Google can open an existing account only when both sides have confirmed the
      // email. Otherwise someone could register your address first and wait for you.
      accountLinking: { enabled: true, requireLocalEmailVerified: true },
    },
    user: {
      // The current address must agree first. Then the new address gets its own confirmation link.
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: ({ user, newEmail, url }) =>
          sendInBackground(
            user.email,
            "Approve your new Aasaas email address",
            `We received a request to change the email address of your Aasaas account to ${newEmail}.\n\nApprove the change:\n${url}\n\nWe will then send a confirmation link to the new address. If you did not request this, ignore this email and change your password.\n\nAasaas`,
          ),
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async (user) => {
          await deleteWorkspacesOwnedBy(user.id);
          await deleteFounder(user.id);
          await (await getAuth().$context).adapter.deleteMany({ model: "twoFactor", where: [{ field: "userId", value: user.id }] });
        },
      },
    },
    databaseHooks: {
      session: { create: { after: async (session, context) => announceLogin(session, context?.path) } },
      user: {
        update: {
          after: async (user, context) => {
            const change = { "/two-factor/verify-totp": "on", "/two-factor/disable": "off" }[context?.path ?? ""];
            if (!change) return;
            await notify({ userId: user.id, key: `two-step:${user.id}:${Date.now()}`, type: "security", title: `Two-step login was switched ${change}`, body: "If this was not you, change your password now and log out all other devices.", href: "/account/security" });
          },
        },
      },
      account: {
        update: {
          after: async (account) => {
            // Google also updates its record at every login. Only a password record matters here.
            if (account.providerId === "credential") {
              await notify({ userId: account.userId, key: `password:${account.id}:${Date.now()}`, type: "security", title: "Your password was changed", body: "If this was not you, reset your password now and log out all devices.", href: "/account/security" });
            }
          },
        },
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
