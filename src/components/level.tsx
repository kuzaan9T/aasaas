const BARS = { low: 1, medium: 2, high: 3 };

/** How important something is, in words and in one to three bars. */
export function Level({ level, noun }: { level: keyof typeof BARS; noun: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${{ high: "text-destructive", medium: "text-brand-ink", low: "text-muted-foreground" }[level]}`}>
      <svg viewBox="0 0 14 12" aria-hidden="true" className="h-3 w-3.5 shrink-0 fill-current">
        {[0, 1, 2].map((i) => <rect key={i} x={i * 5} y={8 - i * 4} width="4" height={4 + i * 4} rx="1" opacity={i < BARS[level] ? 1 : 0.25} />)}
      </svg>
      {level[0]?.toUpperCase() + level.slice(1)} {noun}
    </span>
  );
}
