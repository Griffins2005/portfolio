import type { FieldNote, WorkItem } from "@/lib/content";
import { getSiteUrl, siteName } from "@/lib/site";

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const base = getSiteUrl();
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function WorkListJsonLd({ items }: { items: readonly WorkItem[] }) {
  const base = getSiteUrl();
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Selected work by ${siteName}`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "SoftwareSourceCode",
        name: item.title,
        description: item.blurb,
        programmingLanguage: item.stack.join(", "),
        url: item.href ?? item.repo ?? `${base}/work`,
        codeRepository: item.repo,
        author: {
          "@type": "Person",
          name: siteName,
          url: base,
        },
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export function ArticleJsonLd({ note }: { note: FieldNote }) {
  const base = getSiteUrl();
  const url = `${base}/field-notes/${note.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: note.title,
    description: note.dek,
    image: [`${base}${note.image}`],
    datePublished: note.dateISO,
    dateModified: note.dateISO,
    author: {
      "@type": "Person",
      name: siteName,
      url: base,
    },
    publisher: {
      "@type": "Person",
      name: siteName,
      url: base,
    },
    mainEntityOfPage: url,
    url,
    keywords: note.kicker,
    citation: note.source.url,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
