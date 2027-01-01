import { Shell } from "@/components/frame";
import { SiteFooter } from "@/components/site-footer";
import { SavedIdea } from "@/components/saved-idea";
import cafe from "@/images/hero/cafe.webp";
import cafeTall from "@/images/hero/cafe-tall.avif";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell home="/">
      <div className="grid flex-1 lg:grid-cols-2 lg:gap-3 lg:px-3">
        {/* Phones do not download the photograph: it is hidden there and loads lazily. */}
        <div className="relative hidden overflow-hidden rounded-3xl lg:block">
          <picture>
            <source type="image/avif" srcSet={cafeTall.src} />
            <img src={cafe.src} width={cafeTall.width} height={cafeTall.height} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[60%_30%]" />
          </picture>
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-frame via-frame/75 to-transparent p-10 pt-40 text-white">
            <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight">Test your idea before you spend your savings.</p>
            <p className="mt-3 max-w-md text-white/90">Seven AI specialists research, calculate and question each other. You make every decision.</p>
          </div>
        </div>
        <main id="content" tabIndex={-1} className="flex rounded-t-3xl bg-background px-4 py-10 lg:rounded-3xl">
          <div className="mx-auto w-full max-w-md lg:my-auto">
            {children}
            <SavedIdea />
          </div>
        </main>
      </div>
      <SiteFooter short />
    </Shell>
  );
}
