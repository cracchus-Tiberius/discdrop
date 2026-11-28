import type { Metadata } from "next";
import { DiscDropHome } from "./disc-drop-home";
import { seasonFor } from "@/lib/season";
import { BRAND_OG_IMAGE, OG_TYPE_WEBSITE } from "@/lib/seo";

export const metadata: Metadata = {
  title: "DiscDrop — Sammenlign diskgolfpriser i Norge",
  description:
    "Finn beste pris på diskgolfdisker fra norske butikker. Sammenlign priser, frakt og lagerstatus. Oppdatert daglig.",
  alternates: {
    canonical: "https://discdrop.net",
  },
  openGraph: {
    title: "DiscDrop — Sammenlign diskgolfpriser i Norge",
    description:
      "Finn beste pris på diskgolfdisker fra norske butikker. Sammenlign priser, frakt og lagerstatus. Oppdatert daglig.",
    url: "https://discdrop.net",
    type: OG_TYPE_WEBSITE,
    images: [BRAND_OG_IMAGE],
  },
};

export default function Home() {
  // Decided here, in the server component, from the build date: the client
  // must not re-decide it from the visitor's clock (see lib/season.ts).
  return <DiscDropHome season={seasonFor(new Date())} />;
}
