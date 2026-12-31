import { z } from "zod";

/** What Aasaas can tell a user about. Security messages cannot be switched off. */
export const NOTIFICATION_TYPES = {
  approval: "Plans and debates ready for your decision",
  failure: "Work that stopped because of an error",
  task: "Tasks that are due or overdue",
  risk: "New high risks",
  finance: "Financial warnings",
  security: "Account security",
} as const;
export type NotificationType = keyof typeof NOTIFICATION_TYPES;
export const OPTIONAL_TYPES = (Object.keys(NOTIFICATION_TYPES) as NotificationType[]).filter((t) => t !== "security");

const types = z.array(z.enum(Object.keys(NOTIFICATION_TYPES) as [NotificationType])).transform((list) => [...new Set(list)]);
export const notificationSettingsSchema = z.object({ muted: types, email: types });
export type NotificationSettings = z.output<typeof notificationSettingsSchema>;
/** Everything inside the application, nothing by email. */
export const NO_NOTIFICATION_SETTINGS: NotificationSettings = { muted: [], email: [] };
