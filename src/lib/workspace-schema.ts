import { z } from "zod";
import { parseMoney } from "./money";

export const STAGES = {
  idea: "Idea stage",
  validating: "Validating with customers",
  launching: "Preparing to launch",
  operating: "In operation",
} as const;

export const CURRENCIES = ["USD", "SOS", "KES", "ETB", "DJF", "EUR", "GBP"] as const;

const optionalText = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);

// Only the name and idea are required. Everything else may stay empty: agents
// must report what is missing instead of guessing it.
export const workspaceSchema = z.object({
  name: z.string().trim().min(2, "Enter a business name").max(100, "Use at most 100 characters"),
  idea: z
    .string()
    .trim()
    .min(20, "Describe your idea in at least 20 characters")
    .max(3000, "Use at most 3,000 characters"),
  stage: z.enum(Object.keys(STAGES) as [keyof typeof STAGES]),
  industry: optionalText(100),
  country: optionalText(100),
  city: optionalText(100),
  currency: z.enum(CURRENCIES),
  budget: z
    .string()
    .trim()
    .refine((value) => value === "" || parseMoney(value) !== null, "Enter a valid amount, such as 1000 or 1000.50"),
  targetCustomers: optionalText(1000),
  goals: optionalText(1000),
  constraints: optionalText(1000),
});

export type WorkspaceInput = z.infer<typeof workspaceSchema>;
