import { notFound } from "next/navigation";
import CaseStudy from "@/app/components/CaseStudy";
import { work } from "@/lib/content";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { siteName } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return work.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const item = work.find((entry) => entry.slug === slug);
  if (!item) return {};
  return createPageMetadata({
    title: `${item.title} — ${item.kicker}`,
    description: item.blurb,
    path: `/work/${slug}`,
    keywords: [item.title, ...item.stack, siteName],
  });
}

export default async function WorkDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = work.find((entry) => entry.slug === slug);
  if (!item) notFound();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Work", path: "/work" },
          { name: item.title, path: `/work/${item.slug}` },
        ]}
      />
      <CaseStudy
        back={{ href: "/work", label: "Work" }}
        kicker={[item.kicker, item.dates ?? item.year, item.archived ? "Archive" : ""].filter(Boolean).join(" · ")}
        title={item.title}
        summary={item.blurb}
        pages={item.pages}
        body={item.body}
        stack={item.stack}
        links={item.links.filter((link) => link.href !== `/work/${item.slug}`)}
        related={item.related}
      />
    </>
  );
}
