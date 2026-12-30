import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, PUT } from "@/app/api/v1/workspaces/[workspaceId]/route";
import { POST } from "@/app/api/v1/workspaces/route";
import { createRun } from "@/engine/engine";
import { deleteWorkspacesOwnedBy, listWorkspaces, requireWorkspace } from "@/lib/workspaces";
import { AuditLogModel } from "@/models/audit-log";
import { RunModel } from "@/models/run";
import { StepModel } from "@/models/step";
import { WorkspaceModel } from "@/models/workspace";
import { setUpTestDb } from "../test-db";

// Only the login is replaced, so each test can choose who is calling.
const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getUser }));

setUpTestDb();

const amina = { id: new Types.ObjectId().toString() };
const bilal = { id: new Types.ObjectId().toString() };
const laundry = {
  name: "Laundry delivery",
  idea: "Collect laundry from homes in Mogadishu and deliver it clean the next day.",
  stage: "idea",
  industry: "",
  country: "Somalia",
  city: "Mogadishu",
  currency: "USD",
  budget: "1000",
  targetCustomers: "",
  goals: "",
  constraints: "",
};

function call(method: string, body?: unknown, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/v1/workspaces", {
    method,
    headers: { origin, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const at = (workspaceId: string) => ({ params: Promise.resolve({ workspaceId }) });
const none = { params: Promise.resolve({}) };

async function createAs(user: typeof amina): Promise<string> {
  getUser.mockResolvedValue(user);
  return (await (await POST(call("POST", laundry), none)).json()).id;
}

beforeEach(() => getUser.mockReset());

describe("creating", () => {
  it("saves the business with money in cents and records the action", async () => {
    const id = await createAs(amina);
    const saved = await WorkspaceModel.findById(id);
    expect(saved).toMatchObject({ name: "Laundry delivery", budgetCents: 100_000 });
    expect(saved?.ownerId.toString()).toBe(amina.id);
    expect(await AuditLogModel.countDocuments({ workspaceId: id })).toBe(1);
  });

  it("keeps an unknown budget as unknown, not zero", async () => {
    getUser.mockResolvedValue(amina);
    const response = await POST(call("POST", { ...laundry, budget: "" }), none);
    expect((await WorkspaceModel.findById((await response.json()).id))?.budgetCents).toBeNull();
  });

  it("explains invalid input field by field and saves nothing", async () => {
    getUser.mockResolvedValue(amina);
    const response = await POST(call("POST", { ...laundry, idea: "short", budget: "lots" }), none);
    expect(response.status).toBe(422);
    expect(Object.keys((await response.json()).fields)).toEqual(["idea", "budget"]);
    expect(await WorkspaceModel.countDocuments()).toBe(0);
  });

  it("ignores an ownerId sent by the browser", async () => {
    getUser.mockResolvedValue(amina);
    const response = await POST(call("POST", { ...laundry, ownerId: bilal.id }), none);
    expect((await WorkspaceModel.findById((await response.json()).id))?.ownerId.toString()).toBe(amina.id);
  });
});

describe("access", () => {
  it("requires a login", async () => {
    getUser.mockResolvedValue(null);
    expect((await POST(call("POST", laundry), none)).status).toBe(401);
  });

  it("refuses requests sent from another website", async () => {
    getUser.mockResolvedValue(amina);
    expect((await POST(call("POST", laundry, "https://evil.example"), none)).status).toBe(403);
  });

  it("hides one user's business from another", async () => {
    const id = await createAs(amina);
    getUser.mockResolvedValue(bilal);
    expect((await PUT(call("PUT", { ...laundry, name: "Stolen" }), at(id))).status).toBe(404);
    expect((await DELETE(call("DELETE"), at(id))).status).toBe(404);
    await expect(requireWorkspace(id, bilal.id)).rejects.toMatchObject({ status: 404 });
    expect(await listWorkspaces(bilal.id)).toHaveLength(0);
    expect((await WorkspaceModel.findById(id))?.name).toBe("Laundry delivery");
  });

  it("treats a malformed id as not found", async () => {
    getUser.mockResolvedValue(amina);
    expect((await PUT(call("PUT", laundry), at("not-an-id"))).status).toBe(404);
  });
});

describe("changing and deleting", () => {
  it("lets the owner edit", async () => {
    const id = await createAs(amina);
    expect((await PUT(call("PUT", { ...laundry, budget: "1500.50" }), at(id))).status).toBe(200);
    expect((await WorkspaceModel.findById(id))?.budgetCents).toBe(150_050);
  });

  it("deletes everything that belongs to the business and nothing else", async () => {
    const id = await createAs(amina);
    const other = await createAs(amina);
    await createRun(new Types.ObjectId(id), "test", [{ key: "a" }]);
    await createRun(new Types.ObjectId(other), "test", [{ key: "a" }]);
    expect((await DELETE(call("DELETE"), at(id))).status).toBe(204);
    for (const model of [RunModel, StepModel, AuditLogModel]) {
      expect(await (model as typeof RunModel).countDocuments({ workspaceId: id })).toBe(0);
      expect(await (model as typeof RunModel).countDocuments({ workspaceId: other })).toBe(1);
    }
  });

  it("removes all of a user's businesses when the account is deleted", async () => {
    await createAs(amina);
    await createAs(amina);
    await createAs(bilal);
    await deleteWorkspacesOwnedBy(amina.id);
    expect(await listWorkspaces(amina.id)).toHaveLength(0);
    expect(await listWorkspaces(bilal.id)).toHaveLength(1);
  });
});
