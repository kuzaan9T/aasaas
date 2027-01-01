/** The same opening for every page after login: what it is, one line about it and its main action. */
export function PageTitle({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div className="max-w-2xl min-w-0">
        <h1 className="text-[1.6875rem] leading-tight font-bold tracking-tight break-words sm:text-[2rem]">{title}</h1>
        {children && <div className="mt-1.5 leading-relaxed text-muted-foreground">{children}</div>}
      </div>
      {action}
    </div>
  );
}
