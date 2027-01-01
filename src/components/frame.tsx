import { Logo } from "./logo";

/** The black area around every page, with the same bar and logo before and after login. */
export function Shell({ home, bar, theme, children }: { home: string; bar?: React.ReactNode; theme?: string; children: React.ReactNode }) {
  return (
    <div data-theme={theme} className="flex min-h-dvh flex-col bg-frame">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:font-medium focus:text-foreground">Skip to content</a>
      <header className="flex h-16 shrink-0 items-center gap-1 px-4 text-sm font-medium text-white sm:gap-2 sm:px-6 lg:h-18">
        <span className="mr-auto"><Logo href={home} /></span>
        {bar}
      </header>
      {children}
    </div>
  );
}

/** For links in the black bar. */
export const BAR_LINK = "rounded-md px-2 py-2 whitespace-nowrap hover:bg-white/10 sm:px-3";

/** The white page inside the black frame. The sections stand on the frame, or on a phone at the top of the page. */
export function Frame({ nav, children }: { nav?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={`min-h-[calc(100dvh-4rem)] rounded-t-3xl bg-background px-4 pt-5 pb-10 sm:px-6 lg:min-h-[calc(100dvh-4.5rem)] lg:rounded-none lg:bg-transparent lg:px-3 lg:pt-0 lg:pb-3 ${nav ? "lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-3" : "lg:flex"}`}>
      {nav}
      <main id="content" tabIndex={-1} className="min-w-0 outline-none lg:flex-1 lg:rounded-3xl lg:bg-background lg:p-10">
        <div className="mx-auto max-w-[80rem]">{children}</div>
      </main>
    </div>
  );
}

/** "contents" lets the phone menu stay visible along the whole page, not only beside the name. */
export const FRAME_NAV = "contents lg:sticky lg:top-3 lg:flex lg:max-h-[calc(100dvh-1.5rem)] lg:flex-col lg:self-start lg:overflow-y-auto lg:pr-1 lg:text-white";

/** A page with one short message, used when nothing else can be shown. */
export function MessagePage({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <Shell home="/">
      <Frame>
        <div className="mx-auto max-w-md py-16">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-2 mb-6 text-muted-foreground">{text}</p>
          {children}
        </div>
      </Frame>
    </Shell>
  );
}
