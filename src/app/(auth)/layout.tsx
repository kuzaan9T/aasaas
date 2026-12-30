import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-sm px-4 py-12 sm:py-20">
      <Logo href="/" />
      <div className="mt-8">{children}</div>
    </main>
  );
}
