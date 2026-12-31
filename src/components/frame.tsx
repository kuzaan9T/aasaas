/** The white page inside the black frame. The sections stand on the frame, or on a phone at the top of the page. */
export function Frame({ nav, children }: { nav?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`min-h-[calc(100dvh-4rem)] rounded-t-3xl bg-background px-4 pt-5 pb-10 sm:px-6 lg:min-h-[calc(100dvh-4.5rem)] lg:rounded-none lg:bg-transparent lg:px-3 lg:pt-0 lg:pb-3 ${nav ? "lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-3" : "lg:flex"}`}>
      {nav}
      <main className="min-w-0 lg:flex-1 lg:rounded-3xl lg:bg-background lg:p-10">
        <div className="mx-auto max-w-[80rem]">{children}</div>
      </main>
    </div>
  );
}

/** "contents" lets the phone menu stay visible along the whole page, not only beside the name. */
export const FRAME_NAV = "contents lg:sticky lg:top-3 lg:flex lg:max-h-[calc(100dvh-1.5rem)] lg:flex-col lg:self-start lg:overflow-y-auto lg:pr-1 lg:text-white";
