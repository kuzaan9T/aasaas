import { AppFrame } from "@/components/app-frame";
import { NotFoundText } from "@/components/not-found-text";

/** A page or business that does not exist, or belongs to somebody else. */
export default function NotFound() {
  return <AppFrame workspaceId={null}><NotFoundText /></AppFrame>;
}
