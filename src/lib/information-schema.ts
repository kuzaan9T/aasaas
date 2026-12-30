import { z } from "zod";
import { COST_TYPES, type CostType } from "./finance";
import { parseMoney } from "./money";

export const INFORMATION_KINDS = {
  quotation: "Supplier quotation",
  expense: "Money I actually spent",
  feedback: "Customer feedback",
  competitor: "New competitor",
  change: "Change in my plans",
} as const;
export type InformationKind = keyof typeof INFORMATION_KINDS;

export const money = z
  .string()
  .trim()
  .refine((value) => parseMoney(value) !== null, "Enter an amount such as 120 or 120.50");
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
    message: "Describe what you learned, or add an amount",
  });
export type InformationInput = z.infer<typeof informationSchema>;

export const financeSchema = z.object({
  unitName: z.string().trim().min(2, "Say what one sale is").max(60),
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
