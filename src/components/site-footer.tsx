import Link from "next/link";

const LINKS = [["/#how", "How it works"], ["/demo", "Demo"], ["/#questions", "Questions"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"]] as const;

/** The end of every page before login. */
export function SiteFooter() {
  return (
    <footer className="bg-frame px-4 py-7 text-sm text-white/75 sm:px-6 lg:px-16 xl:px-20">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <p>© {new Date().getFullYear()} Aasaas. Somali for foundation.</p>
        <nav aria-label="Website" className="flex flex-wrap gap-x-6">
          {LINKS.map(([href, name]) => <Link key={href} href={href} className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">{name}</Link>)}
        </nav>
      </div>
      <p className="mt-2 text-xs">The photographs were made with AI.</p>
    </footer>
  );
}
