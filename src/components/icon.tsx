/** Line icons drawn on a 20 by 20 grid, in the same style as the marks of the advisers. */
const PATHS = {
  user: "M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 17a6.5 6.5 0 0 1 13 0",
  sliders: "M3 6h8M15 6h2M3 14h2M9 14h8M13 4v4M7 12v4",
  business: "M3 7h14v9H3zM7 7V4h6v3M3 11h14",
  library: "M4 3v14M8 3v14M12 3.5l4 13",
  team: "M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 16a4.5 4.5 0 0 1 9 0M13 9a2 2 0 1 0 0-4M14 12a4 4 0 0 1 3.5 4",
  memory: "M5 3h10v14l-5-3.5L5 17z",
  bell: "M5 13V9a5 5 0 0 1 10 0v4l1.5 2h-13zM8.5 17.5h3",
  usage: "M4 17V11M10 17V5M16 17V8",
  appearance: "M10 3a7 7 0 1 0 0 14zM10 3a7 7 0 0 1 0 14",
  shield: "M10 2.5l6 2.5v4.5c0 4-2.6 6.7-6 8-3.4-1.3-6-4-6-8V5zM7.5 10l2 2 3.5-4",
  help: "M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM8 8a2 2 0 1 1 2.8 1.8c-.6.3-.8.7-.8 1.4M10 13.8v.1",
  logout: "M8 3H4v14h4M12 6.5l3.5 3.5-3.5 3.5M15.5 10H8",
  chevron: "M5 8l5 5 5-5",
  close: "M5 5l10 10M15 5L5 15",
  chat: "M3 4h14v10H9l-4 3v-3H3z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 fill-none stroke-current stroke-[1.6] ${className}`} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
