import { Shell } from "@/components/frame";
import { SavedIdea } from "@/components/saved-idea";
import { SiteFooter } from "@/components/site-footer";
import { ThemeButton } from "@/components/theme-button";
import cafe from "@/images/hero/cafe.webp";
import cafeTall from "@/images/hero/cafe-tall.avif";
import { browserTheme } from "@/lib/theme";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell bar={<ThemeButton theme={await browserTheme()} />}>
      <div className="grid flex-1 lg:grid-cols-2">
        {/* Phones do not download the photograph: it is hidden there and loads lazily. */}
        <div className="relative hidden overflow-hidden bg-frame lg:block">
          <picture>
            <source type="image/avif" srcSet={cafeTall.src} />
            <img src={cafe.src} width={cafeTall.width} height={cafeTall.height} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[60%_30%]" />
          </picture>
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-frame via-frame/75 to-transparent px-16 pt-40 pb-12 text-white xl:px-20">
            <p className="max-w-md text-3xl leading-tight font-bold tracking-tight">Test your idea before you spend your savings.</p>
            <p className="mt-3 max-w-md text-white/90">Seven AI specialists research and question your plan. You make every decision.</p>
          </div>
        </div>
        <main id="content" tabIndex={-1} className="flex px-4 py-10 outline-none sm:py-14">
          <div className="mx-auto w-full max-w-md lg:my-auto">
            {children}
            <SavedIdea />
          </div>
        </main>
      </div>
      <SiteFooter />
    </Shell>
  );
}
