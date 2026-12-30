import type { StepHandler } from "./process-step";

/** Which code runs for each step key. The seven agents are registered here on Day 2. */
export const handlers: Record<string, StepHandler> = {};
