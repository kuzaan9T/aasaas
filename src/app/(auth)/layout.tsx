import { Logo } from "@/components/logo";
import { SavedIdea } from "@/components/saved-idea";
import cafe from "@/images/hero/cafe.webp";
import cafeTall from "@/images/hero/cafe-tall.avif";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Phones do not download the photograph: it is hidden there and loads lazily. */}
      <div className="relative hidden bg-[#071413] lg:block">
        <picture>
          <source type="image/avif" srcSet={cafeTall.src} />
          <img src={cafe.src} width={cafeTall.width} height={cafeTall.height} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-[60%_30%]" />
        </picture>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col px-4 py-8 sm:py-12">
        <Logo href="/" />
        <div className="my-auto py-10">
          {children}
          <SavedIdea />
        </div>
      </main>
    </div>
  );
}
