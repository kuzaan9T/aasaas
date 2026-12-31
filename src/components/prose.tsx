/** Layout for the privacy and terms pages. */
export function Prose({ title, updated, sections }: { title: string; updated: string; sections: [string, string[]][] }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-10 sm:py-16">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated {updated}</p>
      {sections.map(([heading, paragraphs]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-lg font-semibold">{heading}</h2>
          {paragraphs.map((text) => (
            <p key={text} className="mt-2 leading-relaxed">
              {text}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
