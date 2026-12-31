import Link from "next/link";
import { Dialog } from "radix-ui";
import type { AgentId } from "@/agents/agents";
import { AdviserMark } from "./adviser-mark";
import { Icon } from "./icon";

type Props = { agent?: AgentId; title: string; about: string; /** The same conversation as a page. */ href?: string; children: React.ReactNode };

/** A conversation beside the page on a computer, on the whole screen of a phone. Belongs inside <Dialog.Root>. */
export function SidePanel({ agent, title, about, href, children }: Props) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 dark:bg-black/60" />
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col bg-background shadow-2xl sm:left-auto sm:w-[30rem] sm:border-l">
        <header className="flex items-start gap-3 border-b px-5 py-4 sm:px-6">
          {agent && <AdviserMark id={agent} />}
          <div className="min-w-0 flex-1">
            <Dialog.Title className="font-semibold">{title}</Dialog.Title>
            <p className="line-clamp-2 text-sm break-words text-muted-foreground">{about}</p>
            {href && <Link href={href} className="text-sm text-primary underline">Open full conversation</Link>}
          </div>
          <Dialog.Close aria-label="Close" className="-mt-1 -mr-2 grid size-10 cursor-pointer place-items-center rounded-md hover:bg-accent"><Icon name="close" /></Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
