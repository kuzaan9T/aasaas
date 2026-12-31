import { Frame } from "@/components/frame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Frame>{children}</Frame>;
}
