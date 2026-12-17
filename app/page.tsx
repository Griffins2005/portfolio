import Room from "./room/Room";
import { createPageMetadata } from "@/lib/seo";
import { defaultDescription, defaultTitle } from "@/lib/site";

export const metadata = createPageMetadata({
  title: defaultTitle,
  description: defaultDescription,
  path: "/",
  absoluteTitle: true,
  keywords: [
    "Griffins Lelgut",
    "Cornell",
    "SWE intern",
    "applied AI Cornell",
    "CarbonWatch Kenya",
  ],
});

export default function Home() {
  return <Room />;
}
