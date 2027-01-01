"use client";

import { ShortMessage } from "./short-message";
import { Button } from "./ui/button";

/** A page that could not be loaded. The sidebar around it stays. */
export default function ErrorText({ reset }: { error: Error; reset: () => void }) {
  return (
    <ShortMessage title="This page could not be loaded" text="Your saved information is not affected. Please try again.">
      <Button onClick={reset}>Try again</Button>
    </ShortMessage>
  );
}
