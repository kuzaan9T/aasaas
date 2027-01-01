import Link from "next/link";

/** "Aasaas" is Somali for foundation: an A standing on a base stone. `small` shows only the sign. */
export function Logo({ href, small }: { href: string; small?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight text-white">
      <svg viewBox="5 5 22 22" className="h-6.5 shrink-0" aria-hidden="true">
        <path fill="currentColor" d="M13.6 5h4.8L25 20h-4.9L16 10.2 11.9 20H7z" />
        <path className="fill-brand" d="M5 22h22v5H5z" />
      </svg>
      <span className={small ? "sr-only" : ""}>Aasaas</span>
    </Link>
  );
}
