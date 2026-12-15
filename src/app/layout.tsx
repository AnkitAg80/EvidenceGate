import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans, Martian_Mono } from "next/font/google";
import "./globals.css";

// Display: Bricolage Grotesque, pushed to its condensed width + heavy weight for riso-poster headlines.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

// Body: IBM Plex Sans, a sober workhorse for forms and reading.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

// Data: Martian Mono for indices, offsets, percentages and tags.
const mono = Martian_Mono({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-martian",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Evidence Gate | The decision dossier",
  description:
    "Commit to a belief, audit every customer quote against the transcript, measure the gap, and rule on the record before you build.",
};

export const viewport: Viewport = {
  themeColor: "#253122",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-[100dvh] bg-paper font-sans text-ink antialiased">
        <div className="paper-grid" aria-hidden="true" />
        <div className="paper-grain" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
