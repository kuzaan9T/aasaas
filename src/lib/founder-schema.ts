import { z } from "zod";
import { parseMoney } from "./money";
import { CURRENCIES } from "./workspace-schema";

/** The list of the platform leaves out UTC, although a browser can report it. */
export const TIME_ZONES = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")];

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);
/** A choice that may stay empty. */
const choice = <T extends string>(options: Record<T, string>) => z.union([z.literal(""), z.enum(Object.keys(options) as [T])]);
const list = z.array(z.string().trim().min(1).max(60)).max(20, "Choose at most 20").transform((items) => [...new Set(items)]);

export const profileSchema = z.object({
  country: text(100),
  city: text(100),
  profession: text(100),
  bio: text(500),
  timeZone: z.string().refine((zone) => zone === "" || TIME_ZONES.includes(zone), "Choose a time zone from the list"),
  currency: z.union([z.literal(""), z.enum(CURRENCIES)]),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const EXPERIENCE = { beginner: "Beginner", intermediate: "Intermediate", experienced: "Experienced" } as const;
export const RISK = { conservative: "Conservative", balanced: "Balanced", aggressive: "Aggressive" } as const;
export const ARRANGEMENT = { individual: "On my own", partners: "With partners", team: "With an existing team" } as const;
export const ANSWER_LENGTH = { concise: "Concise", balanced: "Balanced", detailed: "Detailed" } as const;
export const EXPLANATION = { simple: "Simple", professional: "Professional", technical: "Technical" } as const;
export const GOALS = ["Extra income", "Full-time business", "Growth", "Financial independence"];
export const SKILLS = ["Selling", "Bookkeeping", "Marketing", "Managing people", "Driving", "Computer skills", "Cooking", "Repairs"];
export const RESOURCES = ["Car", "Motorcycle", "Equipment", "Workspace", "Computer", "Smartphone"];

export const preferencesSchema = z.object({
  enabled: z.boolean(),
  experience: choice(EXPERIENCE),
  risk: choice(RISK),
  capital: z.string().trim().refine((value) => value === "" || parseMoney(value) !== null, "Enter a valid amount, such as 1000 or 1000.50"),
  capitalCurrency: z.enum(CURRENCIES),
  hoursPerWeek: z.union([z.literal(""), z.coerce.number("Enter a whole number").int("Enter a whole number").min(1, "Enter at least 1 hour").max(120, "Enter at most 120 hours")]),
  skills: list,
  resources: list,
  goals: list,
  arrangement: choice(ARRANGEMENT),
  answerLength: choice(ANSWER_LENGTH),
  explanation: choice(EXPLANATION),
  instructions: text(500),
});
export type PreferencesInput = z.input<typeof preferencesSchema>;
export type Preferences = z.output<typeof preferencesSchema>;

export const NO_PREFERENCES: Preferences = {
  enabled: true, experience: "", risk: "", capital: "", capitalCurrency: "USD", hoursPerWeek: "", skills: [], resources: [], goals: [],
  arrangement: "", answerLength: "", explanation: "", instructions: "",
};

/** The colours of the pages after login. */
export const THEMES = { light: "Light", dark: "Dark", system: "Same as my device" } as const;
export type Theme = keyof typeof THEMES;
export const themeSchema = z.object({ theme: z.enum(Object.keys(THEMES) as [Theme]) });

/** What the agents read about the founder: only what was filled in. Never the name, email, photo or address. */
export type FounderContext = Record<string, string | string[]>;

export function describeFounder(preferences: Preferences, { profession, bio }: Pick<ProfileInput, "profession" | "bio">): FounderContext | null {
  if (!preferences.enabled) return null;
  const p = preferences;
  const facts: Record<string, string | string[] | false> = {
    profession,
    background: bio,
    businessExperience: p.experience && EXPERIENCE[p.experience],
    riskTolerance: p.risk && RISK[p.risk],
    availableCapital: p.capital && `${p.capital} ${p.capitalCurrency}`,
    availableTime: p.hoursPerWeek !== "" && `${p.hoursPerWeek} hours per week`,
    skills: p.skills,
    availableResources: p.resources,
    personalGoals: p.goals,
    workingArrangement: p.arrangement && ARRANGEMENT[p.arrangement],
    answerLength: p.answerLength && ANSWER_LENGTH[p.answerLength],
    explanationLevel: p.explanation && EXPLANATION[p.explanation],
    instructions: p.instructions,
  };
  const filled = Object.entries(facts).filter((fact): fact is [string, string | string[]] => fact[1] !== false && fact[1].length > 0);
  return filled.length > 0 ? Object.fromEntries(filled) : null;
}
