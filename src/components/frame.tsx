import { browserTheme } from "@/lib/theme";
import { Logo } from "./logo";
import { SkipLink } from "./skip-link";

/** The same black bar and logo on every page before login. */
export async function Shell({ bar, children }: { bar?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div data-theme={await browserTheme()} className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="flex h-16 shrink-0 items-center gap-1 bg-frame px-4 text-sm font-medium text-white sm:gap-2 sm:px-6 lg:px-16 xl:px-20">
        <span className="mr-auto"><Logo href="/" /></span>
        {bar}
      </header>
      {children}
    </div>
  );
}

/** For links in the black bar. */
export const BAR_LINK = "rounded-md px-2 py-2 whitespace-nowrap hover:bg-white/10 sm:px-3";
