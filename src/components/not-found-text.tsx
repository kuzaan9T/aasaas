import Link from "next/link";

export function NotFoundText() {
  return (
    <div className="mx-auto max-w-md py-16">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 mb-6 text-muted-foreground">This page may have been removed, or you may not have access to it.</p>
      <Link href="/workspaces" className="font-medium text-primary underline">Go to your businesses</Link>
    </div>
  );
}
