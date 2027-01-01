import { Shell } from "@/components/frame";
import { NotFoundText } from "@/components/not-found-text";

export default function NotFound() {
  return <Shell><main id="content" tabIndex={-1} className="flex-1 outline-none"><NotFoundText /></main></Shell>;
}
