import { NotFoundText } from "@/components/not-found-text";
import { Frame } from "@/components/frame";

/** A page or business that does not exist, or belongs to somebody else. The bar is already there, so this adds only the page. */
export default function NotFound() {
  return <Frame><NotFoundText /></Frame>;
}
