import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd, WorkListJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";
import { work } from "@/lib/content";

export const metadata = createPageMetadata({
  title: "Work — ORCA, Noteleaf, Nestopia",
  description: `Selected software by ${siteName}: ORCA agent safety, Noteleaf, Nestopia, Eidolon Society Lab, StreamSwap, MandateGraph, Counterpoint, GO / NO-GO, and an archive of earlier work.`,
  path: "/work",
  keywords: ["ORCA AI", "Noteleaf", "Nestopia", "Cloudflare Workers AI", "LangGraph portfolio"],
});

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Work", path: "/work" },
        ]}
      />
      <WorkListJsonLd items={work} />
      {children}
    </>
  );
}
