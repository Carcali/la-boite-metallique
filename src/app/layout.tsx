import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import "./globals.scss";

// next/font self-hosts the fonts and exposes them as CSS variables,
// used by --font-body and --font-code in src/styles/_tokens.scss.
const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "La boite métallique",
    template: "%s · La boite métallique",
  },
  description: "Les photos et les papiers de famille, catalogués.",
  // Private family app: never indexed (see CLAUDE.md, rule 9).
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        {/* Lets client components read and update the URL's search params (nuqs). */}
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}
