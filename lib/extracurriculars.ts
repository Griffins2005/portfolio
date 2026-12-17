import { get, order } from "./registry";

export type Activity = {
  id: number;
  /** The record this is in the content registry; also the anchor on the Journey page. */
  key: string;
  title: string;
  date: string;
  location: string;
  imageDescription: string;
  images: string[];
  links: { label: string; href: string; external?: boolean }[];
};

/** The Journey page's chapters. The same records are the episodes on the room's television. */
export const activities: Activity[] = order.community.map((id, index) => {
  const story = get(id);
  return {
    id: index + 1,
    key: story.id,
    title: story.title,
    date: story.dates ?? "",
    location: story.place ?? "",
    imageDescription: story.summary,
    images: (story.photos ?? []).map((photo) => photo.src),
    links: story.links ?? [],
  };
});
