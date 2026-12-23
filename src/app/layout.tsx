import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { THEME_INIT_SCRIPT } from "@/lib/theme";

import "./globals.scss";

// next/font self-hosts the fonts at build time (no request to Google from the
// browser) and exposes them as CSS variables, used by --font-display and
// --font-ui in src/styles/_tokens.scss.
const displayFont = Cormorant_Garamond({
  variable: "--font-display-family",
  subsets: ["latin"],
  weight: "500",
  style: ["normal", "italic"],
});

const uiFont = Inter({
  variable: "--font-ui-family",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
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
    // suppressHydrationWarning: the script below may set data-theme on <html>
    // before React hydrates it (attributes of this element only).
    <html
      lang="fr"
      className={`${displayFont.variable} ${uiFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the theme chosen with the toggle before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {/* Lets client components read and update the URL's search params (nuqs). */}
        <NuqsAdapter>{children}</NuqsAdapter>
      </body>
    </html>
  );
}
