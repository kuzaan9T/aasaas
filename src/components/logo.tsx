import Link from "next/link";

/** "Aasaas" is Somali for foundation: an A built from blocks, standing on a wide base stone. */
export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-lg font-semibold text-primary">
      <svg viewBox="4 5 24 22" className="h-6" aria-hidden="true">
        <path fill="currentColor" d="M13 5h6l2.4 6h-10.8zM9.8 13h12.4l2.4 6H7.4z" />
        <path fill="#d99a26" d="M4 21h24v6H4z" />
      </svg>
      Aasaas
    </Link>
  );
}
