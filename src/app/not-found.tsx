import Link from "next/link";
import { MessagePage } from "@/components/frame";

export default function NotFound() {
  return (
    <MessagePage title="Page not found" text="This page may have been removed, or you may not have access to it.">
      <Link href="/workspaces" className="font-medium text-primary underline">Go to your businesses</Link>
    </MessagePage>
  );
}
