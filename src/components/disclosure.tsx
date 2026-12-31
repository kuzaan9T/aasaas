/** Text that opens on request. The browser's own <details>, so it works with a keyboard and without JavaScript. */
export function Disclosure({ summary, open, className = "", children }: { summary: React.ReactNode; open?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <details open={open} className={`group/fold ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 py-2 font-medium text-primary [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-2 transition-transform group-open/fold:rotate-90 motion-reduce:transition-none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3l5 5-5 5" />
        </svg>
        <span className="min-w-0">{summary}</span>
      </summary>
      {children}
    </details>
  );
}
