import { Shell } from "@/components/frame";
import { SavedIdea } from "@/components/saved-idea";
import cafe from "@/images/hero/cafe.webp";
import cafeTall from "@/images/hero/cafe-tall.avif";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell home="/">
      <div className="grid flex-1 lg:grid-cols-2 lg:gap-3 lg:px-3 lg:pb-3">
        {/* Phones do not download the photograph: it is hidden there and loads lazily. */}
        <div className="relative hidden overflow-hidden rounded-3xl lg:block">
          <picture>
            <source type="image/avif" srcSet={cafeTall.src} />
            <img src={cafe.src} width={cafeTall.width} height={cafeTall.height} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[60%_30%]" />
          </picture>
        </div>
        <main className="flex rounded-t-3xl bg-background px-4 py-10 lg:rounded-3xl">
          <div className="mx-auto w-full max-w-md lg:my-auto">
            {children}
            <SavedIdea />
          </div>
        </main>
      </div>
    </Shell>
  );
}
