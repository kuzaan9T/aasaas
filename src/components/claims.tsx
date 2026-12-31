import type { Claim } from "@/agents/agents";
import { Disclosure } from "./disclosure";

export type SourceLinks = Record<string, { url: string; title: string }>;

type Basis = Claim["basis"] | "actual";

/** Each kind of evidence differs in words, symbol and line, so nobody has to tell them apart by colour alone. */
const BASIS: Record<Basis, { text: string; ink: string; line: string; icon: string }> = {
  source: { text: "Web source", ink: "text-primary", line: "border-solid border-primary", icon: "M6.5 9.5l3-3M7 4.5l1.2-1.2a3 3 0 0 1 4.3 4.3L11.3 8.8M9 11.5l-1.2 1.2a3 3 0 0 1-4.3-4.3L4.7 7.2" },
  founder: { text: "Provided by you", ink: "text-foreground", line: "border-double border-foreground/60", icon: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3.5 13.5a4.5 4.5 0 0 1 9 0" },
  actual: { text: "Confirmed amount", ink: "text-foreground", line: "border-double border-foreground/60", icon: "M3 8.5l3.5 3.5L13 4.5" },
  calculated: { text: "Calculated result", ink: "text-foreground", line: "border-double border-primary", icon: "M4 2.5h8v11H4zM6 5h4M6 8h.1M8 8h.1M10 8h.1M6 11h.1M8 11h.1M10 11h.1" },
  recommendation: { text: "Recommendation", ink: "text-primary", line: "border-dotted border-primary", icon: "M3 8h9.5M9 4.5L12.5 8 9 11.5" },
  assumption: { text: "Unverified assumption", ink: "text-brand-ink", line: "border-dashed border-brand", icon: "M5.5 6a2.5 2.5 0 1 1 3.6 2.2C8.3 8.6 8 9 8 10M8 12.6v.1" },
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
            <a key={ref} href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 py-0.5 wrap-anywhere text-primary underline">
              {source.title || ref}
            </a>
          )
        );
      })}
    </span>
  );
}

/** How many statements of each kind there are, readable while the statements themselves are folded. */
export function countBasis(items: Claim[]) {
  const words = { source: ["web source", "web sources"], founder: ["fact provided by you", "facts provided by you"], calculated: ["calculated result", "calculated results"], recommendation: ["recommendation", "recommendations"], assumption: ["assumption", "assumptions"] } as const;
  return (["source", "founder", "calculated", "recommendation", "assumption"] as const)
    .map((basis) => [items.filter((c) => c.basis === basis).length, words[basis]] as const)
    .filter(([count]) => count > 0)
    .map(([count, [one, many]]) => `${count} ${count === 1 ? one : many}`)
    .join(", ");
}

/** Statements with what they are based on, so facts and guesses never look the same. After `limit` the rest is folded. */
export function Claims({ items, sources, limit = Infinity }: { items: Claim[]; sources: SourceLinks; limit?: number }) {
  if (items.length === 0) return <p className="mt-2 text-sm text-muted-foreground">No findings for this section.</p>;
  const list = (part: Claim[]) => (
    <ul className="mt-3 space-y-5">
      {part.map((claim, i) => (
        <li key={i} className={`border-l-4 pl-4 leading-relaxed break-words ${BASIS[claim.basis].line}`}>
          {claim.text}
          <BasisLabel basis={claim.basis} sourceRefs={claim.sourceRefs} sources={sources} />
        </li>
      ))}
    </ul>
  );
  return <Folded items={items} limit={limit} list={list} />;
}

export function TextList({ title, items, limit = Infinity }: { title: string; items: string[]; limit?: number }) {
  if (items.length === 0) return null;
  const list = (part: string[]) => (
    <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
      {part.map((text, i) => <li key={i} className="break-words">{text}</li>)}
    </ul>
  );
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      <Folded items={items} limit={limit} list={list} />
    </section>
  );
}

/** Never folds a single item: "1 more" would take as much room as the item. */
function Folded<T>({ items, limit, list }: { items: T[]; limit: number; list: (part: T[]) => React.ReactNode }) {
  if (items.length <= limit + 1) return list(items);
  return (
    <>
      {list(items.slice(0, limit))}
      <Disclosure summary={`Show ${items.length - limit} more`} className="mt-2 text-sm">
        <div className="text-base">{list(items.slice(limit))}</div>
      </Disclosure>
    </>
  );
}
