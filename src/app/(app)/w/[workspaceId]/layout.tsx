import { WorkspaceNav } from "@/components/workspace-nav";
import { loadWorkspace } from "@/lib/load-workspace";

type Props = { children: React.ReactNode; params: Promise<{ workspaceId: string }> };

export default async function WorkspaceLayout({ children, params }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  return (
    <>
      <h1 className="text-2xl font-semibold break-words">{workspace.name}</h1>
      <WorkspaceNav base={`/w/${workspace.id}`} />
      {children}
    </>
  );
}
