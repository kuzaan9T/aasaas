import { FRAME_NAV, Frame } from "@/components/frame";
import { SectionNav } from "@/components/section-nav";

/** The same arrangement as a business: sections beside the page, or behind one button on a phone. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Frame
      nav={
        <div className={FRAME_NAV}>
          <h1 className="mb-4 text-lg leading-snug font-semibold lg:mb-0 lg:px-3 lg:pt-3">Account</h1>
          <SectionNav area="account" base="/account" />
        </div>
      }
    >
      {children}
    </Frame>
  );
}
