"use client";

import { Frame } from "@/components/frame";
import { Button } from "@/components/ui/button";

/** A page after login that could not be loaded. The bar with the menu stays. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Frame>
      <div className="mx-auto max-w-md py-16">
        <h1 className="text-2xl font-semibold">This page could not be loaded</h1>
        <p className="mt-2 mb-6 text-muted-foreground">Your saved information is not affected. Please try again.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </Frame>
  );
}
