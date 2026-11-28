import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { BRAND_OG_IMAGE, OG_TYPE_WEBSITE } from "@/lib/seo";

// Self-hosted, not next/font/google: that one downloads the font from Google
// at build time, so a Google hiccup fails the whole build (it did, 2026-11-13).
// One variable file covers every weight we use (200-800 on the wght axis) and
// the full Latin-1 range, æøå included. OFL-1.1 licence alongside it in
// app/fonts/OFL-bricolage-grotesque.txt; source: @fontsource-variable/bricolage-grotesque 5.3.0.
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque-latin-wght-normal.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
});

// The new design system's three faces (see "Design System" in CLAUDE.md).
// Same doctrine as Bricolage: self-hosted variable woff2 from @fontsource-
// variable/* 5.3.0, latin subset (U+0000-00FF covers æøå), OFL beside them.
// preload: false while no page uses them yet — a browser only fetches a
// font-face something actually renders in, so they cost nothing until a page
// switches over. Flip to preload once the header uses them on every page.
// Pixelify has no ▼/→ glyphs in this subset: draw arrows as SVG, or use ↓/↑.
const familjen = localFont({
  src: "./fonts/familjen-grotesk-latin-wght-normal.woff2",
  variable: "--font-familjen",
  weight: "400 700",
  display: "swap",
  preload: false,
});
const instrument = localFont({
  src: "./fonts/instrument-sans-latin-wght-normal.woff2",
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
  preload: false,
});
const pixelify = localFont({
  src: "./fonts/pixelify-sans-latin-wght-normal.woff2",
  variable: "--font-pixelify",
  weight: "400 700",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "DiscDrop — Sammenlign diskgolfpriser i Norge",
  description:
    "Finn beste pris på diskgolfdisker fra norske butikker. Sammenlign priser, frakt og lagerstatus. Oppdatert daglig.",
  keywords: [
    "diskgolf",
    "diskgolf norge",
    "kjøp diskgolfdisker",
    "diskgolf pris",
    "sammenlign diskgolfpriser",
    "disc golf",
  ],
  // No manual `icons` entry here — app/favicon.ico, app/icon.svg, and
  // app/apple-icon.png (Next's file-convention icons) already generate the
  // correct <link> tags automatically; adding one here would just produce
  // a duplicate/conflicting tag alongside them.
  manifest: "/site.webmanifest",
  metadataBase: new URL("https://discdrop.net"),
  alternates: {
    canonical: "https://discdrop.net",
    languages: {
      "nb": "https://discdrop.net",
    },
  },
  openGraph: {
    title: "DiscDrop — Sammenlign diskgolfpriser i Norge",
    description:
      "Finn beste pris på diskgolfdisker fra norske butikker. Sammenlign priser, frakt og lagerstatus.",
    url: "https://discdrop.net",
    type: OG_TYPE_WEBSITE,
    images: [BRAND_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "DiscDrop — Sammenlign diskgolfpriser i Norge",
    description:
      "Finn beste pris på diskgolfdisker fra norske butikker. Sammenlign priser, frakt og lagerstatus.",
    images: [BRAND_OG_IMAGE.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="nb"
      className={`${bricolage.variable} ${familjen.variable} ${instrument.variable} ${pixelify.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
