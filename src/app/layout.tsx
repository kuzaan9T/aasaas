import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

const title = "Aasaas | AI-powered business planning";
const description = "Research, evaluate and develop your business idea with seven AI specialists. You review the evidence and make every decision.";

export const metadata: Metadata = {
  title: { default: title, template: "%s | Aasaas" },
  description,
  openGraph: { type: "website", siteName: "Aasaas", title, description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
