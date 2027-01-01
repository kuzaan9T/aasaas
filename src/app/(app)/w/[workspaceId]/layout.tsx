import type { Metadata } from "next";
import { AppFrame } from "@/components/app-frame";
import { ArchivedNotice } from "@/components/archived-notice";
import { loadWorkspace } from "@/lib/load-workspace";

type Props = { children: React.ReactNode; params: Promise<{ workspaceId: string }> };

/** The name of the business stands in the title of every tab. */
export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { name } = await loadWorkspace((await params).workspaceId);
  return { title: { default: name, template: `%s, ${name} | Aasaas` } };
}

export default async function WorkspaceLayout({ children, params }: Props) {
  const workspace = await loadWorkspace((await params).workspaceId);
  return (
    <AppFrame workspaceId={workspace.id}>
      {workspace.archivedAt && <ArchivedNotice id={workspace.id} />}
      {children}
    </AppFrame>
  );
}
