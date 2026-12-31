import { Types } from "mongoose";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT as SAVE_THEME } from "@/app/api/v1/account/appearance/route";
import { GET as EXPORT } from "@/app/api/v1/account/export/route";
import { DELETE as REMOVE_PHOTO, GET as PHOTO, POST as SAVE_PHOTO } from "@/app/api/v1/account/photo/route";
import { DELETE as CLEAR_PREFERENCES, PUT as SAVE_PREFERENCES } from "@/app/api/v1/account/preferences/route";
import { PUT as SAVE_PROFILE } from "@/app/api/v1/account/profile/route";
import { deleteFounder, founderContext, getFounder } from "@/lib/founder";
import { FounderModel } from "@/models/founder";
import { WorkspaceModel } from "@/models/workspace";
import { setUpTestDb } from "../test-db";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getUser }));
setUpTestDb();

const amina = { id: new Types.ObjectId().toString(), name: "Amina", email: "amina@example.com" };
const bilal = { id: new Types.ObjectId().toString(), name: "Bilal", email: "bilal@example.com" };
const laundry = new Types.ObjectId();
beforeEach(() => getUser.mockResolvedValue(amina));

const profile = { country: "Somalia", city: "Mogadishu", profession: "Nurse", bio: "", timeZone: "Africa/Mogadishu", currency: "USD" };
const preferences = {
  enabled: true, experience: "beginner", risk: "conservative", capital: "500", capitalCurrency: "USD", hoursPerWeek: "20", skills: ["Selling", "Selling"], resources: ["Motorcycle"], goals: [],
  arrangement: "", answerLength: "", explanation: "simple", instructions: "",
};
function send(route: unknown, method: string, body?: unknown) {
  const isForm = body instanceof FormData;
  const headers = new Headers({ origin: "http://localhost:3000" });
  if (isForm) headers.set("content-length", "1000");
  const request = new Request("http://localhost:3000/api", { method, headers, body: isForm ? body : body === undefined ? undefined : JSON.stringify(body) });
  return (route as (r: Request, c: unknown) => Promise<Response>)(request, { params: Promise.resolve({}) });
}

describe("profile and preferences", () => {
  it("tells the agents what the founder filled in, and never who they are", async () => {
    expect(await founderContext(amina.id, laundry)).toBeUndefined();
    expect((await send(SAVE_PROFILE, "PUT", profile)).status).toBe(200);
    expect((await send(SAVE_PREFERENCES, "PUT", preferences)).status).toBe(200);
    expect(await founderContext(amina.id, laundry)).toEqual({
      profession: "Nurse", businessExperience: "Beginner", riskTolerance: "Conservative", availableCapital: "500 USD", availableTime: "20 hours per week",
      skills: ["Selling"], availableResources: ["Motorcycle"], explanationLevel: "Simple",
    });
    expect(await founderContext(bilal.id, laundry)).toBeUndefined();
  });
  it("tells the agents nothing after switching off or clearing", async () => {
    await send(SAVE_PROFILE, "PUT", profile);
    await send(SAVE_PREFERENCES, "PUT", { ...preferences, enabled: false });
    expect(await founderContext(amina.id, laundry)).toBeUndefined();
    await send(CLEAR_PREFERENCES, "DELETE");
    expect((await getFounder(amina.id)).preferences.experience).toBe("");
  });
  it("refuses wrong values and people who are not logged in", async () => {
    expect((await send(SAVE_PREFERENCES, "PUT", { ...preferences, capital: "lots" })).status).toBe(422);
    expect((await send(SAVE_PREFERENCES, "PUT", { ...preferences, hoursPerWeek: 400 })).status).toBe(422);
    expect((await send(SAVE_PROFILE, "PUT", { ...profile, timeZone: "Mars" })).status).toBe(422);
    getUser.mockResolvedValue(null);
    expect((await send(SAVE_PROFILE, "PUT", profile)).status).toBe(401);
  });
});

describe("the theme", () => {
  it("is light until the user chooses another, and refuses unknown values", async () => {
    expect((await getFounder(amina.id)).theme).toBe("light");
    expect((await send(SAVE_THEME, "PUT", { theme: "dark" })).status).toBe(200);
    expect((await send(SAVE_THEME, "PUT", { theme: "pink" })).status).toBe(422);
    expect((await getFounder(amina.id)).theme).toBe("dark");
    expect((await getFounder(bilal.id)).theme).toBe("light");
  });
});

describe("the photo", () => {
  const upload = (bytes: Buffer) => {
    const form = new FormData();
    form.set("photo", new File([new Uint8Array(bytes)], "me.jpg"));
    return send(SAVE_PHOTO, "POST", form);
  };
  it("is made small, loses hidden data and is private", async () => {
    const large = await sharp({ create: { width: 900, height: 500, channels: 3, background: "red" } }).withExif({ IFD0: { Copyright: "secret place" } }).jpeg().toBuffer();
    expect((await upload(large)).status).toBe(200);
    const saved = Buffer.from(await (await send(PHOTO, "GET")).arrayBuffer());
    expect(await sharp(saved).metadata()).toMatchObject({ format: "webp", width: 256, height: 256 });
    expect(saved.includes("secret place")).toBe(false);
    getUser.mockResolvedValue(bilal);
    expect((await send(PHOTO, "GET")).status).toBe(404);
    getUser.mockResolvedValue(amina);
    await send(REMOVE_PHOTO, "DELETE");
    expect((await send(PHOTO, "GET")).status).toBe(404);
  });
  it("must be a real picture", async () => {
    expect((await upload(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).status).toBe(422);
  });
});

it("exports only the user's own data, and deletes the profile with the account", async () => {
  await send(SAVE_PROFILE, "PUT", profile);
  const business = { idea: "Collect laundry from homes.", stage: "idea", currency: "USD" } as const;
  await WorkspaceModel.create([{ ...business, ownerId: amina.id, name: "Laundry" }, { ...business, ownerId: bilal.id, name: "Tea stall" }]);
  const text = await (await send(EXPORT, "GET")).text();
  expect(text).toContain("Laundry");
  expect(text).toContain("Nurse");
  expect(text).not.toContain("Tea stall");
  await deleteFounder(amina.id);
  expect(await FounderModel.countDocuments()).toBe(0);
});
