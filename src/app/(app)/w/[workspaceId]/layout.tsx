import { ArchivedNotice } from "@/components/archived-notice";
import { SectionNav } from "@/components/section-nav";
import { loadWorkspace } from "@/lib/load-workspace";

type Props = { children: React.ReactNode; params: Promise<{ workspaceId: string }> };

export default async function WorkspaceLayout({ children, params }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
      {/* "contents" lets the phone menu stay visible along the whole page, not only beside the name. */}
      <div className="contents lg:sticky lg:top-8 lg:block lg:self-start">
        <h1 className="mb-4 text-lg leading-snug font-semibold break-words lg:mb-0 lg:px-3 lg:text-xl">{workspace.name}</h1>
        <SectionNav area="business" base={`/w/${workspace.id}`} />
      </div>
      <div className="min-w-0">
        {workspace.archivedAt && <ArchivedNotice id={workspace.id} />}
        {children}
      </div>
    </div>
  );
}
