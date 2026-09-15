import type { Metadata } from "next";
import { siteName, twitterHandle } from "@/lib/site";

type PageMetaOptions = {
  title: string;
  description: string;
  path: `/${string}` | "/";
  keywords?: string[];
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
  absoluteTitle?: boolean;
  publishedTime?: string;
};

export function createPageMetadata({
  title,
  description,
  path,
  keywords = [],
  type = "website",
  image = "/opengraph-image",
  imageAlt,
  absoluteTitle = false,
  publishedTime,
}: PageMetaOptions): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${siteName}`;
  const ogImage = {
    url: image,
    width: 1200,
    height: 630,
    alt: imageAlt ?? fullTitle,
  };

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    keywords: keywords.length ? keywords : undefined,
    authors: [{ name: siteName }],
    creator: siteName,
    alternates: {
      canonical: path,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: `${siteName} — Portfolio`,
      locale: "en_US",
      type,
      images: [ogImage],
      ...(type === "article"
        ? {
            publishedTime,
            authors: [siteName],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      creator: twitterHandle,
      site: twitterHandle,
      images: [image],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}
