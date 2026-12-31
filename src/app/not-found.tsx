import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        This page may have been removed, or you may not have access to it.
      </p>
      <Link href="/workspaces" className="mt-6 inline-block font-medium text-primary underline">
        Go to your businesses
      </Link>
    </main>
  );
}
