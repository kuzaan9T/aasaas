import mongoose, { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as READ, PUT as SAVE_SETTINGS } from "@/app/api/v1/account/notifications/route";
import { PUT as ARCHIVE } from "@/app/api/v1/workspaces/[workspaceId]/archive/route";
import { POST as COPY } from "@/app/api/v1/workspaces/[workspaceId]/copy/route";
import { DELETE as DELETE_DOCUMENT, PUT as RENAME_DOCUMENT } from "@/app/api/v1/workspaces/[workspaceId]/documents/[documentId]/route";
import { GET as EXPORT } from "@/app/api/v1/workspaces/[workspaceId]/export/route";
import { PUT as SAVE_FINANCE } from "@/app/api/v1/workspaces/[workspaceId]/finance/route";
import { GET as DOWNLOAD } from "@/app/api/v1/workspaces/[workspaceId]/library/[kind]/[itemId]/route";
import { DELETE as DELETE_BUSINESS } from "@/app/api/v1/workspaces/[workspaceId]/route";
import { POST as ADD_TASK } from "@/app/api/v1/workspaces/[workspaceId]/tasks/route";
import { claimStep, completeStep, createRun, failStep, settleRun } from "@/engine/engine";
import { sendEmail } from "@/lib/email";
import { listLibrary } from "@/lib/library";
import { checkTasks, countUnread, notify } from "@/lib/notifications";
import { userUsage } from "@/lib/usage";
import { DocumentModel } from "@/models/document";
import { FounderModel } from "@/models/founder";
import { NotificationModel } from "@/models/notification";
import { RunModel } from "@/models/run";
import { TaskModel } from "@/models/task";
import { UsageModel } from "@/models/usage";
import { type WorkspaceDoc, WorkspaceModel } from "@/models/workspace";
import { setUpTestDb } from "../test-db";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getUser }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));
setUpTestDb();

const amina = { id: new Types.ObjectId().toString() };
const bilal = { id: new Types.ObjectId().toString() };
let workspace: WorkspaceDoc;
beforeEach(async () => {
  vi.mocked(sendEmail).mockClear();
  getUser.mockResolvedValue(amina);
  workspace = await WorkspaceModel.create({ ownerId: amina.id, name: "Laundry", idea: "Collect laundry from homes.", stage: "idea", currency: "USD", budgetCents: 100_000 });
});
async function send(route: unknown, method: string, body?: unknown, ids: Record<string, string> = {}) {
  const request = new Request("http://localhost:3000/api", { method, headers: { origin: "http://localhost:3000" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return (route as (r: Request, c: unknown) => Promise<Response>)(request, { params: Promise.resolve({ workspaceId: workspace.id, ...ids }) });
}
const titles = async () => (await NotificationModel.find().sort({ _id: 1 })).map((n) => n.title);

describe("notifications", () => {
  it("announces finished and failed work once, to the owner", async () => {
    const run = await createRun(workspace._id, "plan", [{ key: "a" }], { needsApproval: true });
    await completeStep((await claimStep())!, {});
    await Promise.all([settleRun(run._id), settleRun(run._id)]);
    await createRun(workspace._id, "boardroom", [{ key: "b" }]);
    await failStep((await claimStep())!, "no credit", { retry: false });
    expect(await titles()).toEqual(["Your business plan is ready for review", "Boardroom session stopped because of an error"]);
    expect(await countUnread(amina.id)).toBe(2);
    expect(await countUnread(bilal.id)).toBe(0);
    const [first] = await NotificationModel.find();
    getUser.mockResolvedValue(bilal);
    await send(READ, "POST", { id: first!.id });
    await send(READ, "POST", {});
    expect(await countUnread(amina.id)).toBe(2);
    getUser.mockResolvedValue(amina);
    await send(READ, "POST", { id: first!.id });
    expect(await countUnread(amina.id)).toBe(1);
  });
  it("follows the calendar of the owner and leaves archived businesses alone", async () => {
    const task = (title: string, dueDate: string, status: "todo" | "completed" = "todo") => TaskModel.create({ workspaceId: workspace._id, title, priority: "high", dueDate, status });
    await Promise.all([task("Late", "2027-01-01"), task("Tomorrow", "2027-01-03"), task("Later", "2027-01-04"), task("Done", "2027-01-01", "completed"), task("No date", "")]);
    const evening = new Date("2027-01-02T12:00:00Z");
    await checkTasks(evening);
    await checkTasks(evening);
    expect((await titles()).sort()).toEqual(["A task is due tomorrow", "A task is overdue"]);
    // In Mogadishu the next day begins three hours before UTC.
    await FounderModel.updateOne({ userId: amina.id }, { $set: { profile: { timeZone: "Africa/Mogadishu" } } }, { upsert: true });
    await checkTasks(new Date("2027-01-02T22:00:00Z"));
    expect(await NotificationModel.countDocuments({ body: /Later/ })).toBe(1);
    await NotificationModel.deleteMany({});
    await send(ARCHIVE, "PUT", { archived: true });
    await checkTasks(evening);
    expect(await titles()).toEqual([]);
  });
  it("warns about money again only after the problem was solved", async () => {
    const save = (price: string) => send(SAVE_FINANCE, "PUT", { unitName: "bag", price, monthlyUnits: { conservative: 10, base: 20, optimistic: 30 }, costs: [{ label: "Rent", type: "fixed", amount: "60", basis: "founder", sourceRefs: [] }] });
    await save("1");
    await save("2");
    expect(await titles()).toEqual(["Your figures show a monthly loss"]);
    await save("50");
    expect(await titles()).toEqual([]);
    await save("1");
    expect(await titles()).toEqual(["Your figures show a monthly loss"]);
  });
  it("respects what the user wants, except for security", async () => {
    await mongoose.connection.collection("user").insertOne({ _id: new Types.ObjectId(amina.id), email: "amina@example.com", emailVerified: true });
    expect((await send(SAVE_SETTINGS, "PUT", { muted: ["task", "security"], email: ["risk"] })).status).toBe(200);
    const event = { userId: amina.id, title: "Hello", href: "/workspaces" };
    await notify({ ...event, key: "1", type: "task" });
    await notify({ ...event, key: "2", type: "security" });
    await notify({ ...event, key: "3", type: "risk" });
    await notify({ ...event, key: "3", type: "risk" });
    expect((await NotificationModel.distinct("key")).sort()).toEqual(["2", "3"]);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(vi.mocked(sendEmail).mock.calls[0]![0]).toMatchObject({ to: "amina@example.com", subject: "Hello" });
    await mongoose.connection.collection("user").deleteMany({});
  });
});

describe("managing a business", () => {
  it("can be archived and restored, and is read-only in between", async () => {
    await createRun(workspace._id, "plan", [{ key: "a" }]);
    expect((await send(ARCHIVE, "PUT", { archived: true })).status).toBe(409);
    await RunModel.deleteMany({});
    expect((await send(ARCHIVE, "PUT", { archived: true })).status).toBe(200);
    const task = { title: "Visit a laundry", description: "", priority: "high", status: "todo", milestone: "", dueDate: "", dependsOn: [] };
    expect((await send(ADD_TASK, "POST", task)).status).toBe(409);
    expect((await send(EXPORT, "GET")).status).toBe(200);
    await send(ARCHIVE, "PUT", { archived: false });
    expect((await send(ADD_TASK, "POST", task)).status).toBe(201);
    getUser.mockResolvedValue(bilal);
    for (const [route, method, body] of [[ARCHIVE, "PUT", { archived: true }], [COPY, "POST"], [EXPORT, "GET"]] as const) expect((await send(route, method, body)).status).toBe(404);
  });
  it("copies the profile and nothing else, and deleting removes the messages", async () => {
    await TaskModel.create({ workspaceId: workspace._id, title: "Old task", priority: "low" });
    const { id } = await (await send(COPY, "POST")).json();
    expect(await WorkspaceModel.findById(id)).toMatchObject({ name: "Laundry (copy)", budgetCents: 100_000 });
    expect(await TaskModel.countDocuments({ workspaceId: id })).toBe(0);
    await notify({ userId: amina.id, workspaceId: workspace._id, key: "x", type: "risk", title: "Risk", href: "/" });
    expect((await send(DELETE_BUSINESS, "DELETE")).status).toBe(204);
    expect(await NotificationModel.countDocuments()).toBe(0);
  });
});

describe("library and usage", () => {
  it("finds, renames, downloads and deletes only the items of the user", async () => {
    const other = await WorkspaceModel.create({ ownerId: bilal.id, name: "Tea", idea: "Sell tea near the port.", stage: "idea", currency: "USD" });
    const make = (workspaceId: Types.ObjectId, name: string) => DocumentModel.create({ workspaceId, name, type: "txt", sizeBytes: 10, text: "Two machines <script>alert(1)</script>\n\nDelivery included" });
    const [mine, theirs] = await Promise.all([make(workspace._id, "quotation.txt"), make(other._id, "secret.txt")]);
    expect((await listLibrary([workspace], { query: "QUOT" })).map((i) => i.title)).toEqual(["quotation.txt"]);
    expect(await listLibrary([workspace], { kind: "decision" })).toEqual([]);

    const file = await send(DOWNLOAD, "GET", undefined, { kind: "document", itemId: mine.id });
    expect(file.headers.get("content-disposition")).toBe('attachment; filename="quotation-txt.html"');
    const html = await file.text();
    expect(html).toContain("Delivery included");
    expect(html).not.toContain("<script>");
    for (const ids of [{ kind: "document", itemId: theirs.id }, { kind: "secrets", itemId: mine.id }, { kind: "document", itemId: "1" }]) expect((await send(DOWNLOAD, "GET", undefined, ids)).status).toBe(404);

    expect((await send(RENAME_DOCUMENT, "PUT", { title: "Machines from Ali" }, { documentId: mine.id })).status).toBe(200);
    expect((await send(RENAME_DOCUMENT, "PUT", { title: "Machines" }, { documentId: theirs.id })).status).toBe(404);
    expect((await listLibrary([workspace], {}))[0]!.title).toBe("Machines from Ali");
    expect((await send(DELETE_DOCUMENT, "DELETE", undefined, { documentId: mine.id })).status).toBe(204);
  });
  it("counts only what the user did", async () => {
    const other = await WorkspaceModel.create({ ownerId: bilal.id, name: "Tea", idea: "Sell tea near the port.", stage: "idea", currency: "USD" });
    const runId = new Types.ObjectId();
    await UsageModel.create([{ workspaceId: workspace._id, runId, service: "m", reservedMicros: 9_000_000, costMicros: 500_000 }, { workspaceId: other._id, runId, service: "m", reservedMicros: 9_000_000, costMicros: 2_000_000 }]);
    await RunModel.create({ workspaceId: workspace._id, kind: "plan", status: "completed" });
    expect(await userUsage(amina.id)).toMatchObject({ businesses: 1, month: { requests: 1, dollars: 0.5, plans: 1, debates: 0 }, today: { jobs: 0, jobLimit: 15 }, sharedLimitReached: false });
  });
});
