import Link from "next/link";
import { ShortMessage } from "./short-message";

export function NotFoundText() {
  return (
    <ShortMessage title="Page not found" text="This page may have been removed, or you may not have access to it.">
      <Link href="/workspaces" className="font-medium text-primary underline">Go to your businesses</Link>
    </ShortMessage>
  );
}
