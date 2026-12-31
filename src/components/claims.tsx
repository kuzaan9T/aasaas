import type { Claim } from "@/agents/agents";

export type SourceLinks = Record<string, { url: string; title: string }>;

type Basis = Claim["basis"] | "actual";

/** Each kind of evidence differs in words, symbol and line, so nobody has to tell them apart by colour alone. */
const BASIS: Record<Basis, { text: string; ink: string; line: string; icon: string }> = {
  source: { text: "Web source", ink: "text-primary", line: "border-solid border-primary", icon: "M6.5 9.5l3-3M7 4.5l1.2-1.2a3 3 0 0 1 4.3 4.3L11.3 8.8M9 11.5l-1.2 1.2a3 3 0 0 1-4.3-4.3L4.7 7.2" },
  founder: { text: "From you", ink: "text-foreground", line: "border-double border-foreground/60", icon: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3.5 13.5a4.5 4.5 0 0 1 9 0" },
  actual: { text: "Confirmed amount", ink: "text-foreground", line: "border-double border-foreground/60", icon: "M3 8.5l3.5 3.5L13 4.5" },
  assumption: { text: "Assumption, not checked", ink: "text-brand-ink", line: "border-dashed border-brand", icon: "M5.5 6a2.5 2.5 0 1 1 3.6 2.2C8.3 8.6 8 9 8 10M8 12.6v.1" },
};

type LabelProps = { basis: Basis; sourceRefs: string[]; sources: SourceLinks; founderText?: string };

/** Says where a statement or an amount comes from, with links to its web sources. */
export function BasisLabel({ basis, sourceRefs, sources, founderText }: LabelProps) {
  const { text, ink, icon } = BASIS[basis];
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
      <span className={`inline-flex items-center gap-1.5 font-medium ${ink}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-current stroke-[1.5]" strokeLinecap="round" strokeLinejoin="round">
          <path d={icon} />
        </svg>
        {basis === "founder" && founderText ? founderText : text}
      </span>
      {sourceRefs.map((ref) => {
        const source = sources[ref];
        return (
          source && (
            <a key={ref} href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="py-0.5 break-words text-primary underline">
              {source.title || ref}
            </a>
          )
        );
      })}
    </span>
  );
}

/** Statements with what they are based on, so facts and guesses never look the same. */
export function Claims({ items, sources }: { items: Claim[]; sources: SourceLinks }) {
  if (items.length === 0) return <p className="mt-2 text-sm text-muted-foreground">Nothing to report here.</p>;
  return (
    <ul className="mt-2 space-y-4">
      {items.map((claim, i) => (
        <li key={i} className={`border-l-4 pl-3 ${BASIS[claim.basis].line}`}>
          {claim.text}
          <BasisLabel basis={claim.basis} sourceRefs={claim.sourceRefs} sources={sources} />
        </li>
      ))}
    </ul>
  );
}

export function TextList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ul>
    </section>
  );
}
