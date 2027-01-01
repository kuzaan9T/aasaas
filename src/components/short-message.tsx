/** One short message, used when nothing else can be shown. */
export function ShortMessage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 mb-6 text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
