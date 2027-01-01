import Link from "next/link";
import { Logo } from "./logo";

const GROUPS = [
  { title: "Product", links: [["/#how", "How it works"], ["/#specialists", "Specialists"], ["/demo", "Demo"], ["/#questions", "Questions"]] },
  { title: "Legal", links: [["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"]] },
] as const;
const ACCOUNT = [["/login", "Log in"], ["/register", "Create account"]] as const;
const WORKSPACE = [["/workspaces", "Open workspace"], ["/account", "Account settings"]] as const;

const link = "inline-block py-1 text-white/85 underline-offset-4 hover:text-white hover:underline";

/** The end of every page before login. The login pages use the short form, so the form stays the main thing. */
export function SiteFooter({ short, loggedIn }: { short?: boolean; loggedIn?: boolean }) {
  const year = <p>© {new Date().getFullYear()} Aasaas</p>;
  if (short) {
    return (
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4 text-sm text-white/75 sm:px-6">
        {year}
        <nav aria-label="Legal" className="flex gap-6">
          {GROUPS[1].links.map(([href, name]) => <Link key={href} href={href} className={link}>{name}</Link>)}
        </nav>
      </footer>
    );
  }
  return (
    <footer className="px-4 pt-12 pb-6 text-sm text-white/75 sm:px-6 lg:px-[4.75rem] xl:px-[5.75rem]">
      <div className="grid gap-x-8 gap-y-10 md:grid-cols-[2fr_3fr]">
        <div>
          <Logo href="/" />
          <p className="mt-4 max-w-xs leading-relaxed">Aasaas is Somali for foundation. Research, question and plan your business before you spend.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {[GROUPS[0], { title: "Account", links: loggedIn ? WORKSPACE : ACCOUNT }, GROUPS[1]].map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="font-semibold text-white">{title}</h2>
              <ul className="mt-2 space-y-1">
                {links.map(([href, name]) => <li key={href}><Link href={href} className={link}>{name}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mt-10 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-white/15 pt-5">
        {year}
        <p>AI-generated imagery for illustrative purposes.</p>
      </div>
    </footer>
  );
}
