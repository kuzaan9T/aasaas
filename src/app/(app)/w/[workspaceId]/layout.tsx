import { WorkspaceNav } from "@/components/workspace-nav";
import { loadWorkspace } from "@/lib/load-workspace";

type Props = { children: React.ReactNode; params: Promise<{ workspaceId: string }> };

export default async function WorkspaceLayout({ children, params }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  return (
    <div className="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
      <div className="mb-6 lg:sticky lg:top-8 lg:mb-0 lg:self-start">
        <h1 className="text-2xl leading-tight tracking-tight lg:text-xl font-semibold break-words lg:px-3">{workspace.name}</h1>
        <WorkspaceNav base={`/w/${workspace.id}`} />
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
