"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-24">
      <h1 className="text-2xl font-semibold">This page could not be loaded</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Your saved information is not affected. Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
