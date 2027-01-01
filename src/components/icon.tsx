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
  overview: "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z",
  plan: "M5 2.5h7l3.5 3.5v11.5H5zM12 2.5V6h3.5M8 10h5M8 13.5h5",
  boardroom: "M4 11h12M6 11v5M14 11v5M10 8a2.2 2.2 0 1 0 0-4.4A2.2 2.2 0 0 0 10 8zM4 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  play: "M6 4l10 6-10 6z",
  tasks: "M3.5 3.5h13v13h-13zM7 10l2.2 2.2L13.5 8",
  risk: "M10 3l8 14H2zM10 8.5v4M10 14.8v.1",
  add: "M10 4v12M4 10h12",
  history: "M4 6.5A7 7 0 1 1 3 10M4 3v3.5h3.5M10 6.5V10l2.5 2",
  settings: "M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4",
  check: "M4 10.5l4 4L16 6",
  open: "M6 14L14 6M7.5 6H14v6.5",
  chat: "M3 4h14v10H9l-4 3v-3H3z",
  spark: "M10 2.5l1.9 5.6 5.6 1.9-5.6 1.9L10 17.5l-1.9-5.6L2.5 10l5.6-1.9z",
  layers: "M10 3l7 3.5-7 3.5-7-3.5zM3 10l7 3.5 7-3.5M3 13.5L10 17l7-3.5",
  dots: "M4.5 10h.01M10 10h.01M15.5 10h.01",
  collapse: "M10 5l-5 5 5 5M15.5 5l-5 5 5 5",
  menu: "M3 6h14M3 10h14M3 14h14",
  up: "M10 16V4M5 9l5-5 5 5",
  right: "M4 10h12M11 5l5 5-5 5",
  next: "M8 5l5 5-5 5",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 fill-none stroke-current stroke-[1.6] ${className}`} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
