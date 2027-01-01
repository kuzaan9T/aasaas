import type { Metadata } from "next";
import Link from "next/link";
import { ArchivedNotice } from "@/components/archived-notice";
import { FRAME_NAV, Frame } from "@/components/frame";
import { Icon } from "@/components/icon";
import { SectionNav } from "@/components/section-nav";
import { loadWorkspace } from "@/lib/load-workspace";
import { ConversationModel } from "@/models/conversation";

/** The name of the business stands in the title of every tab. */
export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { name } = await loadWorkspace((await params).workspaceId);
  return { title: { default: name, template: `%s, ${name} | Aasaas` } };
}

type Props = { children: React.ReactNode; params: Promise<{ workspaceId: string }> };
const item = "flex items-center gap-3 rounded-md px-3 py-2 text-[0.9375rem] text-white/85 hover:bg-white/10";

export default async function WorkspaceLayout({ children, params }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  const base = `/w/${workspace.id}`;
  const chats = await ConversationModel.find({ workspaceId: workspace._id }).sort({ updatedAt: -1 }).limit(3).select("title").lean();
  const nav = (
    <div className={FRAME_NAV}>
      <div className="mb-4 lg:mb-0 lg:px-3 lg:pt-3">
        <h1 className="text-lg leading-snug font-semibold break-words">{workspace.name}</h1>
        <Link href="/workspaces" className="text-sm text-muted-foreground hover:underline lg:text-white/70">Switch business</Link>
      </div>
      <SectionNav area="business" base={base} />
      <div className="hidden lg:block">
        {chats.length > 0 && (
          <nav aria-label="Recent conversations" className="mt-4 border-t border-white/20 pt-4">
            <h2 className="px-3 pb-1 text-sm text-white/70">Recent conversations</h2>
            {chats.map((chat) => (
              <Link key={String(chat._id)} href={`${base}/conversations/${chat._id}`} className={item}><Icon name="chat" /><span className="truncate">{chat.title}</span></Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
  return (
    <Frame nav={nav}>
      {workspace.archivedAt && <ArchivedNotice id={workspace.id} />}
      {children}
    </Frame>
  );
}
