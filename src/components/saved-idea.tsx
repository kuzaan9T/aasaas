"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDraft } from "@/lib/draft";

/** Shows a visitor that the idea from the home page is still there while they log in. */
export function SavedIdea() {
  const idea = useDraft();
  const registering = usePathname() === "/register";
  if (!idea) return null;
  return (
    <section aria-label="Your idea" className="mt-8 border-l-4 border-brand pl-4 text-sm">
      <p className="line-clamp-3 break-words">“{idea}”</p>
      <p className="mt-1 text-muted-foreground">Your idea is saved in this browser. {registering ? "To continue with it, open the confirmation email on this device." : "You can continue with it after you log in."}</p>
    </section>
  );
}

/** On the list of businesses: the way back to an idea that was not saved as a business yet. */
export function ContinueIdea() {
  const idea = useDraft();
  if (!idea) return null;
  return (
    <section aria-label="Your unfinished idea" className="mb-8 border-l-4 border-brand pl-4">
      <p className="line-clamp-2 break-words">“{idea}”</p>
      <Link href="/workspaces/new" className="mt-1 inline-block font-medium text-primary underline">Continue with this idea</Link>
    </section>
  );
}
