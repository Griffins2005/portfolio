/**
 * The room's view of the content registry. Nothing is written here: the books, journals, pins,
 * episodes and directory lines are records from lib/registry.ts, placed on the furniture that
 * already exists. The slot counts are fixed by `order` in the registry.
 */
import { find, get, order, type ContentRecord, type Page, type Photo } from "./registry";

export type RoomLink = { label: string; href: string; external?: boolean };

export type ShelfId = "projects" | "research" | "reading";

/** Another place in the room where a related record is kept. Following one moves the visitor there. */
export type RoomRef = { id: string; label: string } & (
  | { to: "book"; shelf: ShelfId; index: number }
  | { to: "journal"; index: number }
  | { to: "tv"; episode: string }
  | { to: "globe"; place: string }
  | { to: "crt"; command: string }
);

export type Volume = {
  id: string;
  /** What the spine says. */
  title: string;
  /** What the spine has no room for: the rest of the full title, shown under it on the note pad. */
  detail?: string;
  kicker: string;
  /** Read straight through when there are no pages. */
  paragraphs: string[];
  pages?: Page[];
  links?: RoomLink[];
  related?: RoomRef[];
};

export type Journal = Volume & {
  dates: string;
  place: string;
};

const shelfOf: [ShelfId, readonly string[]][] = [
  ["projects", order.library],
  ["research", order.researchShelf],
  ["reading", order.readingShelf],
];

/** Where in the room a record is kept. Anything with no object of its own is read on the terminal. */
export function refFor(id: string): RoomRef {
  const item = get(id);
  for (const [shelf, ids] of shelfOf) {
    const index = ids.indexOf(id);
    if (index >= 0) return { id, to: "book", shelf, index, label: `${item.title} · shelf` };
  }
  const journal = (order.journals as readonly string[]).indexOf(id);
  if (journal >= 0) return { id, to: "journal", index: journal, label: `${item.role?.spine ?? item.title} · desk` };
  if (item.kind === "story") return { id, to: "tv", episode: id, label: `${item.title} · television` };
  if (item.kind === "place") return { id, to: "globe", place: id, label: `${item.title} · globe` };
  return { id, to: "crt", command: `open ${id}`, label: `${item.role ? item.role.title : item.title} · terminal` };
}

const refs = (ids: readonly string[] | undefined) => (ids ?? []).map(refFor);

function linksOf(item: ContentRecord): RoomLink[] {
  const links: RoomLink[] = [...(item.links ?? [])];
  // The same record as a plain page, for anyone who would sooner read it outside the room.
  if (item.route && !links.some((link) => link.href === item.route)) links.push({ label: "As a page", href: item.route });
  return links;
}

/** "Eidolon Society Lab (Town Simulator)" on a spine marked "Eidolon Society Lab" leaves "(Town Simulator)". */
export function beyondSpine(item: ContentRecord): string | undefined {
  if (!item.fullTitle || item.fullTitle === item.title) return undefined;
  const rest = item.fullTitle.startsWith(item.title) ? item.fullTitle.slice(item.title.length).trim() : "";
  return rest.startsWith("(") ? rest : item.fullTitle;
}

function volume(id: string): Volume {
  const item = get(id);
  return {
    id,
    title: item.title,
    detail: beyondSpine(item),
    kicker: item.kicker ?? "",
    paragraphs: item.body ?? [item.summary],
    pages: item.pages,
    links: linksOf(item),
    related: refs(item.relatedIds),
  };
}

export const projects: Volume[] = order.library.map(volume);

export const research: Volume[] = order.researchShelf.map(volume);

export const reading: Volume[] = order.readingShelf.map((id) => {
  const item = get(id);
  if (id !== "field-notes") return { ...volume(id), related: undefined };
  // The Field Notes volume is a contents page: one line for each dispatch, and a link to it.
  const notes = (item.relatedIds ?? []).map((other) => get(other));
  return {
    id,
    title: item.title,
    kicker: item.kicker ?? "",
    paragraphs: notes.map((note) => `${note.title}. ${note.summary}`),
    links: [
      { label: "All field notes", href: item.route ?? "/field-notes" },
      ...notes.map((note) => ({ label: note.title, href: note.route ?? "/field-notes" })),
    ],
  };
});

export const journals: Journal[] = order.journals.map((id) => {
  const item = get(id);
  return {
    ...volume(id),
    title: item.role?.spine ?? item.title,
    kicker: item.role?.title ?? item.kicker ?? "",
    dates: item.dates ?? "",
    place: item.place ?? "",
  };
});

export const shelves = {
  projects,
  research,
  reading,
} as const;

export const shelfOrder: ShelfId[] = ["projects", "research", "reading"];

export type PlaceChapter = { title: string; paragraphs: string[]; related: RoomRef[] };

export const places = order.places.map((id) => {
  const item = get(id);
  if (!item.geo) throw new Error(`room: ${id} has no position`);
  return {
    id,
    name: item.title,
    lat: item.geo.lat,
    lon: item.geo.lon,
    chapters: item.geo.chapters.map((chapter): PlaceChapter => ({
      title: chapter.title,
      paragraphs: chapter.paragraphs,
      related: refs(chapter.relatedIds),
    })),
    paragraphs: item.geo.chapters.flatMap((chapter) => chapter.paragraphs),
  };
});

export type Episode = {
  id: string;
  title: string;
  when: string;
  where: string;
  text: string;
  photos: Photo[];
  links: RoomLink[];
  related: RoomRef[];
};

/** GriffinsTV, Community channel: the same records as the Journey page, with their own photographs. */
export const episodes: Episode[] = order.community.map((id) => {
  const item = get(id);
  return {
    id,
    title: item.title,
    when: item.dates ?? "",
    where: item.place ?? "",
    text: item.summary,
    photos: item.photos ?? [],
    links: linksOf(item),
    // From the television, only the ways on to another object in the room; a record that is text alone is already a link.
    related: refs(item.relatedIds).filter((ref) => ref.to !== "tv" && ref.to !== "crt"),
  };
});

export const directories: RoomLink[] = order.directory.flatMap((id) => get(id).links ?? []);

export const aboutLines: string[] = get("profile").body ?? [];

export const nowLines: string[] = get("now").body ?? [];

export { find, get, order };

export const GEO_CREDIT =
  "Arrival geography uses Natural Earth land and country outlines and a simplified Kenya county mesh adapted from DebunkTech/kenya-map. The western mark sits inside Uasin Gishu. It is not a home address.";

export const MUSIC_CREDIT = "Intro music: “Numinous Shine” by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0.";

export const SPACE_CREDIT =
  "The Sun, Mercury and Venus use Solar System Scope textures (CC BY 4.0), from NASA elevation and imagery. The Earth photograph is NASA's Blue Marble.";
