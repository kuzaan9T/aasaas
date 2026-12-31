import { createOTP } from "@better-auth/utils/otp";
import mongoose from "mongoose";
import { beforeEach, describe, expect, it } from "vitest";
import { getAuth } from "@/lib/auth";
import { NotificationModel } from "@/models/notification";
import { setUpTestDb } from "../test-db";

setUpTestDb();

const email = "amina@example.com";
const password = "correct-horse-battery";
const secrets = () => mongoose.connection.collection("twoFactor");
let userId: string;

/** A browser: it keeps its cookies from one request to the next. */
function browser(name: string) {
  const cookies = new Map<string, string>();
  return async (path: string, body: object = {}) => {
    const response = await getAuth().handler(
      new Request(`http://localhost:3000/api/auth${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", "user-agent": name, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; ") },
        body: JSON.stringify(body),
      }),
    );
    for (const line of response.headers.getSetCookie()) {
      const [pair = ""] = line.split(";");
      const at = pair.indexOf("=");
      if (/max-age=0/i.test(line)) cookies.delete(pair.slice(0, at));
      else cookies.set(pair.slice(0, at), pair.slice(at + 1));
    }
    return { status: response.status, data: await response.json().catch(() => null), loggedIn: [...cookies.keys()].some((k) => k.includes("session_token")) };
  };
}
const laptop = "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0";
const phone = "Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile";
const codeFor = (uri: string) => createOTP(new TextDecoder().decode(fromBase32(new URL(uri).searchParams.get("secret")!))).totp();
function fromBase32(text: string) {
  const bits = [...text].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  return Uint8Array.from(bits.match(/.{8}/g) ?? [], (byte) => parseInt(byte, 2));
}

/** Logs in on the laptop and switches two-step login on. */
async function switchOn() {
  const ask = browser(laptop);
  await ask("/sign-in/email", { email, password });
  const { data } = await ask("/two-factor/enable", { password });
  expect((await ask("/two-factor/verify-totp", { code: await codeFor(data.totpURI) })).status).toBe(200);
  return { ask, uri: data.totpURI as string, codes: data.backupCodes as string[] };
}
const titles = async () => (await NotificationModel.find({ userId }).sort({ createdAt: 1 }).lean()).map((n) => n.title);

beforeEach(async () => {
  const { internalAdapter, password: hasher } = await getAuth().$context;
  await Promise.all(["user", "account", "session", "verification", "twoFactor"].map((name) => mongoose.connection.collection(name).deleteMany({})));
  const user = await internalAdapter.createUser({ email, name: "Amina", emailVerified: true }, { method: "email-password" });
  userId = user.id;
  await internalAdapter.linkAccount({ userId, providerId: "credential", accountId: userId, password: await hasher.hash(password) });
});

describe("two-step login", () => {
  it("needs the password and a correct first code before it is switched on", async () => {
    const ask = browser(laptop);
    await ask("/sign-in/email", { email, password });
    expect((await ask("/two-factor/enable", { password: "wrong-password" })).status).toBe(400);
    await ask("/two-factor/enable", { password });
    expect((await ask("/two-factor/verify-totp", { code: "000000" })).status).toBe(401);
    // A setup that was never finished must not lock anybody out.
    expect((await browser(phone)("/sign-in/email", { email, password })).loggedIn).toBe(true);
  });

  it("stores the secret and the backup codes encrypted", async () => {
    const { uri, codes } = await switchOn();
    const saved = JSON.stringify(await secrets().findOne({}));
    expect(saved).not.toContain(new URL(uri).searchParams.get("secret"));
    expect(saved).not.toContain(codes[0]);
  });

  it("refuses the password alone, and tells the user about a login only when it is complete", async () => {
    const { uri } = await switchOn();
    const ask = browser(phone);
    const first = await ask("/sign-in/email", { email, password });
    expect(first).toMatchObject({ loggedIn: false, data: { twoFactorRedirect: true } });
    expect(await titles()).toEqual(["Two-step login was switched on"]);
    expect((await ask("/two-factor/verify-totp", { code: "000000" })).loggedIn).toBe(false);
    expect((await ask("/two-factor/verify-totp", { code: await codeFor(uri) })).loggedIn).toBe(true);
    expect(await titles()).toEqual(["Two-step login was switched on", "New login to your account"]);
  });

  it("accepts each backup code once", async () => {
    const { codes } = await switchOn();
    for (const loggedIn of [true, false]) {
      const ask = browser(phone);
      await ask("/sign-in/email", { email, password });
      expect((await ask("/two-factor/verify-backup-code", { code: codes[0] })).loggedIn).toBe(loggedIn);
    }
  });

  it("stops guessing", async () => {
    const { uri } = await switchOn();
    for (let login = 0; login < 2; login++) {
      const ask = browser(phone);
      await ask("/sign-in/email", { email, password });
      for (let i = 0; i < 5; i++) await ask("/two-factor/verify-totp", { code: "000000" });
      // This login is over, even with the correct code.
      expect((await ask("/two-factor/verify-totp", { code: await codeFor(uri) })).loggedIn).toBe(false);
    }
    const ask = browser(phone);
    await ask("/sign-in/email", { email, password });
    expect((await ask("/two-factor/verify-totp", { code: await codeFor(uri) })).status).toBe(429);
  });

  it("is switched off only with the password, and disappears with the account", async () => {
    const { ask } = await switchOn();
    expect((await ask("/two-factor/disable", { password: "wrong-password" })).status).toBe(400);
    expect(await secrets().countDocuments()).toBe(1);
    expect((await ask("/delete-user", { password })).status).toBe(200);
    expect(await secrets().countDocuments()).toBe(0);
  });
});
