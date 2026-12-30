import type { Claim } from "@/agents/agents";

export type SourceLinks = Record<string, { url: string; title: string }>;

const BASIS = { source: "", founder: "From you", assumption: "Assumption" };

/** Statements with what they are based on, so facts and guesses never look the same. */
export function Claims({ items, sources }: { items: Claim[]; sources: SourceLinks }) {
  if (items.length === 0) return <p className="mt-2 text-sm text-muted-foreground">Nothing reliable was found.</p>;
  return (
    <ul className="mt-2 space-y-3">
      {items.map((claim, i) => (
        <li key={i} className={claim.basis === "assumption" ? "border-l-2 border-[#d99a26] pl-3" : "border-l-2 border-primary pl-3"}>
          {claim.text}
          <span className="mt-0.5 block text-sm text-muted-foreground">
            {BASIS[claim.basis]}
            {claim.sourceRefs.map((ref) => {
              const source = sources[ref];
              return (
                source && (
                  <a key={ref} href={source.url} target="_blank" rel="noopener noreferrer nofollow" className="mr-3 text-primary underline">
                    {source.title || ref}
                  </a>
                )
              );
            })}
          </span>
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
