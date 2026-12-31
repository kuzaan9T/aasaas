import { z } from "zod";
import type { AgentId, Claim } from "@/agents/agents"; // types only: the instructions of the agents never reach the browser
import { ANSWER_LENGTH } from "./founder-schema";

/** One line about each agent, in the words of the founder. */
export const ROLES: Record<AgentId, string> = {
  market_researcher: "Finds competitors, prices and customers, and says when nothing reliable was found.",
  business_analyst: "Works out what customers pay for and what makes them stay.",
  operations_planner: "Plans equipment, people, suppliers and the daily work.",
  financial_analyst: "Explains your costs, prices and results, and answers “what if” questions.",
  marketing_strategist: "Plans how to win and keep your first customers with little money.",
  critic: "Looks for weak assumptions, contradictions and missing evidence.",
  project_manager: "Turns advice into decisions, tasks and an order of work.",
};

export const agentId = z.enum(Object.keys(ROLES) as [AgentId]);

/** What a conversation is about. Only its place is sent. The server reads the text itself. */
export const topicSchema = z.object({
  kind: z.enum(["report", "finance", "statement", "risk", "task"]),
  id: z.string().regex(/^([a-f0-9]{24})?$/),
  part: z.string().max(60).default(""),
});
export type Topic = z.infer<typeof topicSchema>;

export const MAX_MESSAGE = 1000;
export const messageSchema = z.object({ text: z.string().trim().min(2, "Write your question").max(MAX_MESSAGE, `Use at most ${MAX_MESSAGE} characters`) });
export const newConversationSchema = messageSchema.extend({ agent: agentId, topic: topicSchema.nullable() });

export const MEMORY_SCOPES = { personal: "About you", business: "About a business", conversation: "One conversation" } as const;
export type MemoryScope = keyof typeof MEMORY_SCOPES;

/** Texts that look like a password, a key, a card or a bank number must never become a memory. */
export function looksSecret(text: string) {
  return (
    /\b(pass\s?(word|code|phrase)|pin( code)?|api[ -]?key|secret|token)\b\s*(is|=|:)/i.test(text) ||
    /\b(sk|pk|rk|ghp|xox[bp]|re|tvly)[-_][\w-]{12,}/.test(text) ||
    /\d(?:[ -]?\d){11,}/.test(text)
  );
}
export const memoryText = z
  .string()
  .trim()
  .min(3, "Write what your AI team should remember")
  .max(300, "Use at most 300 characters")
  .refine((text) => !looksSecret(text), "This looks like a password, key or account number. Do not save it here.");

export const agentSettingSchema = z.object({
  displayName: z.string().trim().max(40, "Use at most 40 characters"),
  answerLength: z.union([z.literal(""), z.enum(Object.keys(ANSWER_LENGTH) as [keyof typeof ANSWER_LENGTH])]),
  instructions: z.string().trim().max(500, "Use at most 500 characters"),
});
export type AgentSettingInput = z.infer<typeof agentSettingSchema>;
export const NO_SETTING: AgentSettingInput = { displayName: "", answerLength: "", instructions: "" };

/** A conversation as the browser receives it. */
export type ChatMessage = {
  id: string;
  role: "founder" | "agent";
  text: string;
  basedOn: Claim[];
  proposal: { status: "open" | "approved" | "rejected" | "outdated"; reason: string; rows: { label: string; before: string; after: string }[] } | null;
  memory: { id: string; text: string; scope: MemoryScope } | null;
};
export type ChatView = {
  id: string;
  agent: AgentId;
  agentName: string;
  title: string;
  topic: { label: string; href: string } | null;
  messages: ChatMessage[];
  sources: Record<string, { url: string; title: string }>;
  /** The job that is answering now, or that failed. */
  run: { id: string; working: boolean; error: string | null } | null;
};
