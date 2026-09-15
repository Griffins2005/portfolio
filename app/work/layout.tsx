import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { siteName } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Work",
  description: `Selected work by ${siteName} — ORCA, Noteleaf, Nestopia, CF AI API Copilot, and data projects.`,
  path: "/work",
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
      {children}
    </>
  );
}
