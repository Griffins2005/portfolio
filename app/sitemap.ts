import type { MetadataRoute } from "next";
import { fieldNotes, research, work } from "@/lib/content";
import { getSiteUrl } from "@/lib/site";

const routes: {
  path: "" | "/work" | "/experience" | "/research" | "/live-desk" | "/journey" | "/toolkit" | "/about" | "/field-notes";
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}[] = [
  { path: "", priority: 1, changeFrequency: "weekly" },
  { path: "/work", priority: 0.9, changeFrequency: "monthly" },
  { path: "/experience", priority: 0.9, changeFrequency: "monthly" },
  { path: "/research", priority: 0.8, changeFrequency: "monthly" },
  { path: "/live-desk", priority: 0.7, changeFrequency: "daily" },
  { path: "/journey", priority: 0.7, changeFrequency: "monthly" },
  { path: "/toolkit", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/field-notes", priority: 0.7, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const lastModified = new Date();

  return [
    {
      url: `${base}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      images: [`${base}/headshot.jpeg`],
    },
    ...routes
      .filter((r) => r.path !== "")
      .map(({ path, priority, changeFrequency }) => ({
        url: `${base}${path}`,
        lastModified,
        changeFrequency,
        priority,
      })),
    ...work.map((item) => ({
      url: `${base}/work/${item.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: item.archived ? 0.5 : 0.75,
    })),
    ...research.map((item) => ({
      url: `${base}/research/${item.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
    ...fieldNotes.map((note) => ({
      url: `${base}/field-notes/${note.slug}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.65,
      images: [`${base}${note.image}`],
    })),
  ];
}
