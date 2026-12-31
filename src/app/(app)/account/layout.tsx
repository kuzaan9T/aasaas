import { SectionNav } from "@/components/section-nav";

/** The same arrangement as a business: sections beside the page, or behind one button on a phone. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
      <div className="contents lg:sticky lg:top-8 lg:block lg:self-start">
        <h1 className="mb-4 text-lg leading-snug font-semibold lg:mb-0 lg:px-3 lg:text-xl">Account</h1>
        <SectionNav area="account" base="/account" />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
