import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

// One business-grade family: IBM Plex Sans for all reading and headings, Plex Mono only for IDs and numbers.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evidence Gate | Customer interview evidence review",
  description:
    "Record your prediction, check every customer quote against the transcript, compare your confidence with the evidence, and record a decision before you build.",
};

export const viewport: Viewport = {
  themeColor: "#253122",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-[100dvh] bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
