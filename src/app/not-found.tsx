import { Frame, Shell } from "@/components/frame";
import { NotFoundText } from "@/components/not-found-text";

export default function NotFound() {
  return <Shell home="/"><Frame><NotFoundText /></Frame></Shell>;
}
