import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT as SAVE_FINANCE } from "@/app/api/v1/workspaces/[workspaceId]/finance/route";
import { DELETE } from "@/app/api/v1/workspaces/[workspaceId]/scenarios/[scenarioId]/route";
import { POST } from "@/app/api/v1/workspaces/[workspaceId]/scenarios/route";
import { deleteWorkspace } from "@/lib/workspaces";
import { FinanceModel } from "@/models/finance";
import { ScenarioModel } from "@/models/scenario";
import { WorkspaceModel } from "@/models/workspace";
import { setUpTestDb } from "../test-db";

const getUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/session", () => ({ getUser }));
setUpTestDb();

const amina = { id: new Types.ObjectId().toString() };
const bilal = { id: new Types.ObjectId().toString() };
const form = {
  unitName: "order",
  price: "13",
  monthlyUnits: { conservative: 30, base: 60, optimistic: 90 },
  costs: [{ label: "Rent", type: "fixed", amount: "215", basis: "founder", sourceRefs: [] }],
};
const call = (method: string, body?: unknown) =>
  new Request("http://localhost:3000/api", { method, headers: { origin: "http://localhost:3000", "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });

let id: string;
const at = () => ({ params: Promise.resolve({ workspaceId: id }) });
const save = (name: string, more = {}) => POST(call("POST", { ...form, name, budget: "100", ...more }), at());
const remove = (scenarioId: string) => DELETE(call("DELETE"), { params: Promise.resolve({ workspaceId: id, scenarioId }) });
const finance = async () => (await FinanceModel.findOne({ workspaceId: id }))!;
const apply = async (applied: { basedOn?: string; budget?: string; budgetBefore?: string } = {}) =>
  SAVE_FINANCE(call("PUT", { ...form, applied: { basedOn: (await finance()).updatedAt.toISOString(), budget: "250", budgetBefore: "100.00", ...applied } }), at());

beforeEach(async () => {
  getUser.mockResolvedValue(amina);
  const workspace = await WorkspaceModel.create({ ownerId: amina.id, name: "Laundry", idea: "Collect laundry and return it clean.", stage: "idea", country: "Somalia", currency: "USD", budgetCents: 10_000 });
  id = workspace.id;
  await FinanceModel.create({ workspaceId: id, unitName: "order", priceCents: 1200, monthlyUnits: form.monthlyUnits, costs: [{ label: "Rent", type: "fixed", amountCents: 21_500, basis: "source", sourceRefs: ["S1"] }] });
});

describe("saved scenarios", () => {
  it("keeps a copy and leaves the real figures alone", async () => {
    expect((await save("Higher price")).status).toBe(201);
    expect(await ScenarioModel.findOne()).toMatchObject({ name: "Higher price", budgetCents: 10_000, figures: { priceCents: 1300 } });
    expect((await finance()).priceCents).toBe(1200);
  });
  it("keeps at most three for each business", async () => {
    for (const name of ["One", "Two", "Three"]) expect((await save(name)).status).toBe(201);
    expect((await save("Four")).status).toBe(409);
    expect(await ScenarioModel.countDocuments()).toBe(3);
  });
  it("refuses invalid values", async () => {
    expect((await save("x")).status).toBe(422);
    expect((await save("Good name", { price: "-5" })).status).toBe(422);
    expect(await ScenarioModel.countDocuments()).toBe(0);
  });
  it("cannot be created, applied or deleted by another account", async () => {
    const scenarioId = (await (await save("Mine")).json()).id;
    getUser.mockResolvedValue(bilal);
    expect((await save("Theirs")).status).toBe(404);
    expect((await remove(scenarioId)).status).toBe(404);
    expect((await apply()).status).toBe(404);
    expect(await ScenarioModel.countDocuments()).toBe(1);
    expect((await finance()).priceCents).toBe(1200);
  });
  it("disappear one at a time, or together with the business", async () => {
    const scenarioId = (await (await save("One")).json()).id;
    await save("Two");
    expect((await remove(scenarioId)).status).toBe(204);
    expect(await ScenarioModel.countDocuments()).toBe(1);
    await deleteWorkspace(new Types.ObjectId(id));
    expect(await ScenarioModel.countDocuments()).toBe(0);
  });
});

describe("applying a simulation", () => {
  it("replaces the figures and the starting money", async () => {
    expect((await apply()).status).toBe(200);
    expect((await finance()).priceCents).toBe(1300);
    expect((await WorkspaceModel.findById(id))?.budgetCents).toBe(25_000);
  });
  it("never overwrites figures that changed in the meantime", async () => {
    const basedOn = (await finance()).updatedAt.toISOString();
    await FinanceModel.updateOne({ workspaceId: id }, { priceCents: 900 }, { timestamps: false });
    await FinanceModel.collection.updateOne({ workspaceId: new Types.ObjectId(id) }, { $set: { updatedAt: new Date(Date.now() + 5000) } });
    expect((await apply({ basedOn })).status).toBe(409);
    expect((await finance()).priceCents).toBe(900);
  });
  it("never overwrites a budget that changed in the meantime", async () => {
    await WorkspaceModel.updateOne({ _id: id }, { budgetCents: 77_700 });
    expect((await apply()).status).toBe(409);
    expect((await WorkspaceModel.findById(id))?.budgetCents).toBe(77_700);
    expect((await finance()).priceCents).toBe(1200);
  });
});
