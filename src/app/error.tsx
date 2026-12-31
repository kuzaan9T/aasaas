"use client";

import { MessagePage } from "@/components/frame";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <MessagePage title="This page could not be loaded" text="Your saved information is not affected. Please try again.">
      <Button onClick={reset}>Try again</Button>
    </MessagePage>
  );
}
