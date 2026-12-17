import { notFound } from "next/navigation";
import CaseStudy from "@/app/components/CaseStudy";
import { research } from "@/lib/content";
import { BreadcrumbJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/seo";
import { siteName } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return research.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const item = research.find((entry) => entry.slug === slug);
  if (!item) return {};
  return createPageMetadata({
    title: item.title,
    description: item.summary,
    path: `/research/${slug}`,
    type: "article",
    image: item.photos[0]?.src,
    keywords: [item.title, siteName, "Cornell", "research"],
  });
}

export default async function ResearchDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = research.find((entry) => entry.slug === slug);
  if (!item) notFound();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Research", path: "/research" },
          { name: item.title, path: `/research/${item.slug}` },
        ]}
      />
      <CaseStudy
        back={{ href: "/research", label: "Research" }}
        kicker={[item.kicker, item.dates, item.place].filter(Boolean).join(" · ")}
        title={item.title}
        summary={item.summary}
        pages={item.pages}
        body={[]}
        stack={item.stack}
        links={item.links}
        photos={item.photos}
        related={item.related}
      />
    </>
  );
}
