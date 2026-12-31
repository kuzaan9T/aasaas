import Link from "next/link";

/** "Aasaas" is Somali for foundation: an A standing on a base stone. */
export function Logo({ href, onDark }: { href: string; onDark?: boolean }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight lg:text-2xl ${onDark ? "text-white" : "text-primary"}`}>
      <svg viewBox="5 5 22 22" className="h-7 lg:h-8" aria-hidden="true">
        <path fill="currentColor" d="M13.6 5h4.8L25 20h-4.9L16 10.2 11.9 20H7z" />
        <path className="fill-brand" d="M5 22h22v5H5z" />
      </svg>
      Aasaas
    </Link>
  );
}
