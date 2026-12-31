/** Three questions that fit the state of the business. They are only text: nothing is asked before the founder clicks. */
export function suggestQuestions(state: { planned: boolean; monthlyProfitCents: number | null; openTasks: number; highRisks: number }): string[] {
  const loss = state.monthlyProfitCents !== null && state.monthlyProfitCents < 0;
  return [
    ...(loss ? ["Why am I losing money?"] : []),
    ...(state.openTasks > 0 ? ["What should I prioritize today?"] : []),
    ...(state.highRisks > 0 ? ["Which risk should I reduce first?"] : []),
    ...(state.monthlyProfitCents !== null ? ["How can I reduce my expenses?"] : []),
    ...(state.planned ? ["What is the weakest part of my plan?"] : ["What should I find out before I start?", "Which information is still missing?"]),
    "How do I find my first customers?",
    "What should I decide next?",
  ].slice(0, 3);
}
