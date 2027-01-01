import mongoose, { type Types } from "mongoose";
import { FinanceModel, toFinanceInputs } from "@/models/finance";
import { FounderModel } from "@/models/founder";
import { NotificationModel } from "@/models/notification";
import { RUN_KINDS, type RunDoc, type RunStatus } from "@/models/run";
import { TaskModel } from "@/models/task";
import { type WorkspaceDoc, WorkspaceModel } from "@/models/workspace";
import { connectDb } from "./db";
import { sendEmail } from "./email";
import { getEnv } from "./env";
import { calculateFinance } from "./finance";
import { formatMoney } from "./money";
import { NO_NOTIFICATION_SETTINGS, type NotificationSettings, type NotificationType } from "./notification-types";

// Notifications come only from events the application already recorded. They never use the AI.

type Event = { userId: Types.ObjectId | string; workspaceId?: Types.ObjectId; key: string; type: NotificationType; title: string; body?: string; href: string };

export async function notificationSettings(userId: Types.ObjectId | string): Promise<NotificationSettings> {
  const saved = await FounderModel.findOne({ userId }).select("notifications").lean();
  return { ...NO_NOTIFICATION_SETTINGS, ...saved?.notifications };
}

/** Announces one event once. A problem here is logged and never stops the work that caused it. */
export async function notify({ userId, workspaceId = undefined, ...event }: Event) {
  try {
    await connectDb();
    const settings = await notificationSettings(userId);
    if (event.type !== "security" && settings.muted.includes(event.type)) return;
    const saved = await NotificationModel.updateOne(
      { key: event.key },
      { $setOnInsert: { ...event, body: event.body ?? "", userId, workspaceId: workspaceId ?? null, readAt: null } },
      { upsert: true },
    );
    if (saved.upsertedCount === 0 || !settings.email.includes(event.type)) return;
    // Better Auth keeps the users. The address is always read at the moment of sending.
    const user = await mongoose.connection.collection("user").findOne({ _id: new mongoose.Types.ObjectId(userId) });
    if (!user?.emailVerified) return;
    await sendEmail({
      to: user.email as string,
      subject: event.title,
      text: `${[event.title, event.body].filter(Boolean).join("\n\n")}\n\nOpen in Aasaas:\n${getEnv().APP_URL}${event.href}\n\nYou can switch off these emails under Settings, Notifications.\n\nAasaas`,
    });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) console.error("[notifications]", event.key, error);
  }
}

/** Where the founder continues with a job. */
export const runPath = (run: Pick<RunDoc, "kind" | "id" | "workspaceId">) =>
  `/w/${run.workspaceId}/${run.kind === "boardroom" ? `boardroom/${run.id}` : run.kind === "document" ? "updates" : "plan"}`;

const READY: Partial<Record<RunDoc["kind"], string>> = {
  plan: "Your business plan is ready for review", update: "Your plan update is ready for review", boardroom: "Your Boardroom debate is ready for a decision", document: "Your document is ready for review",
};

/** Called once when a job stops working: it waits for the founder, is finished or failed. */
export async function announceRun(run: RunDoc, status: RunStatus) {
  if (run.kind === "conversation") return; // the answer is already on the screen where it was asked
  const workspace = await WorkspaceModel.findById(run.workspaceId).select("name ownerId").lean().catch(() => null);
  if (!workspace) return;
  const title = status === "failed" ? `${RUN_KINDS[run.kind]} stopped because of an error` : status === "awaiting_information" ? "The Project Manager has questions for you" : READY[run.kind];
  if (!title) return;
  await notify({
    userId: workspace.ownerId, workspaceId: run.workspaceId, key: `run:${run.id}:${status}:${Date.now()}`, type: status === "failed" ? "failure" : "approval",
    title, body: [workspace.name, run.input.question].filter(Boolean).join(": "), href: runPath(run),
  });
}

/** Warns when the figures begin to show a loss or need more money than there is. Once for each new situation. */
export async function checkFinances(workspace: WorkspaceDoc) {
  const saved = await FinanceModel.findOne({ workspaceId: workspace._id });
  if (!saved) return;
  const { scenarios } = calculateFinance(toFinanceInputs(saved));
  const missing = workspace.budgetCents == null ? 0 : scenarios.conservative.cashNeededCents - workspace.budgetCents;
  const money = (cents: number) => formatMoney(cents, workspace.currency);
  const warnings = [
    { id: "loss", active: scenarios.base.profitCents < 0, title: "Your figures show a monthly loss", body: `${workspace.name}: at ${scenarios.base.units} sales per month, the expected loss is ${money(-scenarios.base.profitCents)}.` },
    { id: "budget", active: missing > 0, title: "Your budget may not be enough", body: `${workspace.name}: the conservative scenario requires ${money(missing)} more than your startup budget.` },
  ];
  for (const { id, active, title, body } of warnings) {
    const key = `finance:${workspace.id}:${id}`;
    if (active) await notify({ userId: workspace.ownerId, workspaceId: workspace._id, key, type: "finance", title, body, href: `/w/${workspace.id}/finances` });
    else await NotificationModel.deleteOne({ key }); // solved, so a later loss is news again
  }
}

/** The date on the calendar of that place. */
export const dayIn = (timeZone: string, date: Date) => date.toLocaleDateString("en-CA", { timeZone }); // 2027-01-02

/** Finds tasks that are due by tomorrow or overdue, in the time zone of their owner. The worker repeats it. */
export async function checkTasks(now = new Date()) {
  const horizon = dayIn("UTC", new Date(now.getTime() + 2 * 86_400_000));
  const tasks = await TaskModel.find({ status: { $ne: "completed" }, dueDate: { $gt: "", $lte: horizon } }).select("title dueDate workspaceId").lean();
  if (tasks.length === 0) return;
  const workspaces = await WorkspaceModel.find({ _id: { $in: tasks.map((t) => t.workspaceId) }, archivedAt: null }).select("name ownerId").lean();
  const founders = await FounderModel.find({ userId: { $in: workspaces.map((w) => w.ownerId) } }).select("userId profile.timeZone").lean();
  for (const task of tasks) {
    const workspace = workspaces.find((w) => w._id.equals(task.workspaceId));
    if (!workspace) continue;
    const timeZone = founders.find((f) => f.userId.equals(workspace.ownerId))?.profile?.timeZone || "UTC";
    const today = dayIn(timeZone, now);
    const tomorrow = dayIn(timeZone, new Date(now.getTime() + 86_400_000));
    if (task.dueDate > tomorrow) continue;
    const late = task.dueDate < today;
    await notify({
      userId: workspace.ownerId, workspaceId: workspace._id, key: `task:${task._id}:${task.dueDate}:${late ? "late" : "due"}`, type: "task",
      title: late ? "A task is overdue" : task.dueDate === today ? "A task is due today" : "A task is due tomorrow", body: `${workspace.name}: ${task.title}`, href: `/w/${workspace._id}/tasks`,
    });
  }
}

export const countUnread = (userId: string) => NotificationModel.countDocuments({ userId, readAt: null });

/** The founder has acted on this job, so its messages need no attention any more. */
export async function settleRunNotices(runId: string) {
  await NotificationModel.updateMany({ key: { $regex: `^run:${runId}:` }, readAt: null }, { $set: { readAt: new Date() } });
}

/** Marks one as read, or all without an id. */
export async function markRead(userId: string, id?: string) {
  await NotificationModel.updateMany({ userId, readAt: null, ...(id && { _id: id }) }, { $set: { readAt: new Date() } });
}
