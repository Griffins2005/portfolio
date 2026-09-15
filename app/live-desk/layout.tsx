import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Live Desk — GitHub activity",
  description: `Live GitHub feed for ${siteName} (@Griffins2005): commits, pull requests, and open-source work.`,
  path: "/live-desk",
  keywords: ["Griffins2005", "GitHub portfolio", "open source"],
});

export default function LiveDeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Live Desk", path: "/live-desk" },
        ]}
      />
      {children}
    </>
  );
}
