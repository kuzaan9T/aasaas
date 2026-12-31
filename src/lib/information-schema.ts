import { z } from "zod";
import { COST_TYPES, type CostType, type FinanceInputs } from "./finance";
import { parseMoney } from "./money";

export const INFORMATION_KINDS = {
  quotation: "Supplier quotation",
  expense: "Actual expense",
  feedback: "Customer feedback",
  competitor: "New competitor",
  change: "Change of plan",
} as const;
export type InformationKind = keyof typeof INFORMATION_KINDS;

const money = z
  .string()
  .trim()
  .refine((value) => parseMoney(value) !== null, "Enter a valid amount, such as 120 or 120.50");
export const costType = z.enum(Object.keys(COST_TYPES) as [CostType]);

export const informationSchema = z
  .object({
    kind: z.enum(Object.keys(INFORMATION_KINDS) as [InformationKind]),
    title: z.string().trim().min(3, "Enter a short title").max(150),
    details: z.string().trim().max(3000),
    costs: z.array(z.object({ label: z.string().trim().min(2, "Name this cost").max(100), type: costType, amount: money })).max(15),
    documentId: z.string().regex(/^[a-f0-9]{24}$/).nullable(),
  })
  .refine((v) => v.costs.length > 0 || v.details.length >= 10, {
    path: ["details"],
    message: "Enter at least 10 characters, or add an amount",
  });
export type InformationInput = z.infer<typeof informationSchema>;

export const financeSchema = z.object({
  unitName: z.string().trim().min(2, "Describe what you sell").max(60),
  price: money,
  monthlyUnits: z.object({
    conservative: z.coerce.number<string | number>("Enter a whole number").int().min(0).max(1_000_000),
    base: z.coerce.number<string | number>("Enter a whole number").int().min(0).max(1_000_000),
    optimistic: z.coerce.number<string | number>("Enter a whole number").int().min(0).max(1_000_000),
  }),
  costs: z
    .array(
      z.object({
        label: z.string().trim().min(2, "Name this cost").max(100),
        type: costType,
        amount: money,
        basis: z.enum(["source", "founder", "assumption", "actual"]),
        sourceRefs: z.array(z.string().max(10)).max(10),
      }),
    )
    .max(60),
});

/** Starting money. Empty means that the founder does not know it yet. */
const budget = z.union([z.literal(""), money]);
/** Simulated figures replace the real ones only if those are still the version the simulation started from. */
export const financeChangeSchema = financeSchema.extend({ applied: z.object({ basedOn: z.iso.datetime(), budget, budgetBefore: budget }).optional() });
export const scenarioSchema = financeSchema.extend({ name: z.string().trim().min(2, "Give this scenario a name").max(60, "Use at most 60 characters"), budget });

/** "" -> null: the starting money is unknown, not zero. */
export const toBudget = (text: string) => (text === "" ? null : parseMoney(text));

/** Form values -> whole cents. */
export function toFigures({ unitName, price, monthlyUnits, costs }: z.output<typeof financeSchema>): FinanceInputs {
  return { unitName, monthlyUnits, priceCents: parseMoney(price) ?? 0, costs: costs.map(({ amount, ...cost }) => ({ ...cost, amountCents: parseMoney(amount) ?? 0 })) };
}
