import type { AgentId } from "@/agents/agents";

/** Each specialist has one colour and one sign of their work. The name always stands beside it. */
const MARKS: Record<AgentId, { tile: string; ink: string; path: string }> = {
  market_researcher: { tile: "bg-[#2c4a7c]", ink: "text-[#2c4a7c] dark:text-[#a3bdea]", path: "M9 4a5 5 0 1 0 0 10A5 5 0 0 0 9 4zM13 13l4 4" },
  business_analyst: { tile: "bg-[#4f5d1f]", ink: "text-[#4f5d1f] dark:text-[#bccb84]", path: "M3 7h14v9H3zM7 7V4h6v3M3 11h14" },
  operations_planner: { tile: "bg-[#8a4526]", ink: "text-[#8a4526] dark:text-[#eaa482]", path: "M4 5h.01M4 10h.01M4 15h.01M8 5h9M8 10h9M8 15h9" },
  financial_analyst: { tile: "bg-[#004d4d] dark:bg-[#1f7a75]", ink: "text-[#004d4d] dark:text-[#7cc4b8]", path: "M4 17V11M10 17V7M16 17V3M2 17h16" },
  marketing_strategist: { tile: "bg-[#6d3560]", ink: "text-[#6d3560] dark:text-[#dfa6d1]", path: "M3 8v4h3l8 4V4L6 8zM17 8v4M6 12l1 4" },
  critic: { tile: "bg-[#1a2423] dark:bg-[#5b6864]", ink: "text-foreground", path: "M10 3v9M10 16v.01" },
  project_manager: { tile: "bg-[#7a5208]", ink: "text-brand-ink", path: "M5 17V3h10l-2 3.5L15 10H5" },
};

export function AdviserMark({ id, small }: { id: AgentId; small?: boolean }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-md text-white ${MARKS[id].tile} ${small ? "size-7" : "size-10"}`}>
      <svg viewBox="0 0 20 20" className={`fill-none stroke-current ${small ? "size-4 stroke-2" : "size-5 stroke-[1.75]"}`} strokeLinecap="round" strokeLinejoin="round">
        <path d={MARKS[id].path} />
      </svg>
    </span>
  );
}

export const adviserInk = (id: AgentId) => MARKS[id].ink;
