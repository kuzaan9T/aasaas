/** The same opening for every page of a business: what it is, one line about it and its main action. */
export function PageTitle({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div className="max-w-2xl min-w-0">
        <h2 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">{title}</h2>
        {children && <div className="mt-2 leading-relaxed text-muted-foreground">{children}</div>}
      </div>
      {action}
    </div>
  );
}
