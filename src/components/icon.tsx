/** Line icons drawn on a 20 by 20 grid, in the same style as the marks of the advisers. */
const PATHS = {
  user: "M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 17a6.5 6.5 0 0 1 13 0",
  business: "M3.5 10.5V17h13v-6.5M2.5 7.5L4 3h12l1.5 4.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0M8.5 17v-3.5h3V17",
  library: "M4 3v14M8 3v14M12 3.5l4 13",
  memory: "M5 3h10v14l-5-3.5L5 17z",
  bell: "M5 13V9a5 5 0 0 1 10 0v4l1.5 2h-13zM8.5 17.5h3",
  usage: "M4 17V11M10 17V5M16 17V8",
  moon: "M16.8 11.8A7 7 0 1 1 8.2 3.2a5.6 5.6 0 0 0 8.6 8.6z",
  sun: "M10 13.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM10 2v1.7M10 16.3V18M2 10h1.7M16.3 10H18M4.3 4.3l1.2 1.2M14.5 14.5l1.2 1.2M4.3 15.7l1.2-1.2M14.5 5.5l1.2-1.2",
  upload: "M10 13V3.5M6 7.5l4-4 4 4M3.5 12.5V17h13v-4.5",
  help: "M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM8 8a2 2 0 1 1 2.8 1.8c-.6.3-.8.7-.8 1.4M10 13.8v.1",
  logout: "M8 3H4v14h4M12 6.5l3.5 3.5-3.5 3.5M15.5 10H8",
  chevron: "M5 8l5 5 5-5",
  close: "M5 5l10 10M15 5L5 15",
  overview: "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3zM11 11h6v6h-6z",
  plan: "M5 2.5h7l3.5 3.5v11.5H5zM12 2.5V6h3.5M8 10h5M8 13.5h5",
  boardroom: "M4 11h12M6 11v5M14 11v5M10 8a2.2 2.2 0 1 0 0-4.4A2.2 2.2 0 0 0 10 8zM4 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  tasks: "M3.5 3.5h13v13h-13zM7 10l2.2 2.2L13.5 8",
  add: "M10 4v12M4 10h12",
  history: "M4 6.5A7 7 0 1 1 3 10M4 3v3.5h3.5M10 6.5V10l2.5 2",
  settings: "M8.7 4.4L8.9 2.4L11.1 2.4L11.3 4.4L13.0 5.2L14.6 3.8L16.2 5.4L14.8 7.0L15.6 8.7L17.6 8.9L17.6 11.1L15.6 11.3L14.8 13.0L16.2 14.6L14.6 16.2L13.0 14.8L11.3 15.6L11.1 17.6L8.9 17.6L8.7 15.6L7.0 14.8L5.4 16.2L3.8 14.6L5.2 13.0L4.4 11.3L2.4 11.1L2.4 8.9L4.4 8.7L5.2 7.0L3.8 5.4L5.4 3.8L7.0 5.2zM10 12.4a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z",
  check: "M4 10.5l4 4L16 6",
  chat: "M3 4h14v10H9l-4 3v-3H3z",
  dots: "M4.5 9.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1zM10 9.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1zM15.5 9.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1z",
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
