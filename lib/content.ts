/**
 * The text pages' view of the content registry. Nothing is written here: every value is read from
 * lib/registry.ts by id, in the shapes the pages already use.
 */
import { get, identity, order, type ContentRecord, type Link, type Page } from "./registry";

export const availability = identity.availability;
export const availabilityFocus = identity.availabilityFocus;

export const navItems = [
  { href: "/work", label: "Work" },
  { href: "/experience", label: "Experience" },
  { href: "/research", label: "Research" },
  { href: "/live-desk", label: "Live Desk" },
  { href: "/journey", label: "Journey" },
  { href: "/toolkit", label: "Toolkit" },
  { href: "/field-notes", label: "Field Notes" },
  { href: "/about", label: "About" },
] as const;

/** A link to another record's own page, for "see also" lists. */
export type Related = { id: string; title: string; href: string };

export function relatedOf(item: ContentRecord): Related[] {
  return (item.relatedIds ?? [])
    .map((id) => get(id))
    .filter((other) => other.route)
    .map((other) => ({ id: other.id, title: other.role ? `${other.role.title}, ${other.role.org}` : other.title, href: other.route as string }));
}

export type Role = {
  id: string;
  title: string;
  org: string;
  dates: string;
  place: string;
  logo?: string;
  logoMark?: boolean;
  logoSeal?: boolean;
  summary: string;
  pages: Page[];
  related: Related[];
};

function roleOf(id: string): Role {
  const item = get(id);
  if (!item.role) throw new Error(`content: ${id} is not a role`);
  return {
    id: item.id,
    title: item.role.title,
    org: item.role.org,
    dates: item.dates ?? "",
    place: item.place ?? "",
    logo: item.role.logo,
    logoMark: item.role.logoMark,
    logoSeal: item.role.logoSeal,
    summary: item.summary,
    pages: item.pages ?? [],
    related: relatedOf(item),
  };
}

export const roles: Role[] = order.experience.map(roleOf);

export const programs = order.programs.map((id) => {
  const item = get(id);
  return { id: item.id, name: item.title, detail: item.summary };
});

export const leadership = [get("east-treasurer")].map((item) => ({
  id: item.id,
  title: item.kicker ?? "",
  org: item.title,
  dates: item.dates ?? "",
  detail: item.summary,
  related: relatedOf(item),
}));

export const memberships: string[] = order.memberships.map((id) => get(id).title);

export type WorkItem = {
  id: string;
  slug: string;
  title: string;
  kicker: string;
  year: string;
  dates?: string;
  category: "agents" | "fullstack" | "data";
  blurb: string;
  outcome?: string;
  stack: string[];
  href?: string;
  repo?: string;
  /** Kept for the record, not presented as a primary project. */
  archived: boolean;
  pages: Page[];
  body: string[];
  links: Link[];
  related: Related[];
  open: string[];
};

export const work: WorkItem[] = order.work.map((id) => {
  const item = get(id);
  if (!item.project) throw new Error(`content: ${id} is not a project`);
  return {
    id: item.id,
    slug: item.project.slug,
    // A page has room for the name in full; only a spine in the room is held to the short one.
    title: item.fullTitle ?? item.title,
    kicker: item.project.label,
    year: item.project.year,
    dates: item.dates,
    category: item.project.category,
    blurb: item.summary,
    outcome: item.project.outcome,
    stack: item.stack ?? [],
    href: item.project.href,
    repo: item.project.repo,
    archived: Boolean(item.project.archived),
    pages: item.pages ?? [],
    body: item.body ?? [],
    links: item.links ?? [],
    related: relatedOf(item),
    open: item.open ?? [],
  };
});

const skill = (id: string) => {
  const item = get(id);
  if (!item.skills) throw new Error(`content: ${id} has no skills`);
  return { area: item.title, items: item.skills.items, evidence: item.skills.evidence };
};

const skillAreas = ["skills-languages", "skills-ai-data", "skills-backend-product", "skills-infrastructure"].map(skill);

/** "Python → ORCA, LTSCT · TypeScript → Noteleaf": each technology with the records that show it in use. */
export function provenLine(evidence: { tech: string; ids: string[] }[], limit = 3) {
  return evidence
    .filter((proof) => proof.ids.length > 0)
    .slice(0, limit)
    .map((proof) => `${proof.tech} → ${proof.ids.map((id) => get(id).title).join(", ")}`)
    .join(" · ");
}

export const toolkit = {
  languages: skillAreas[0].items,
  libraries: skillAreas[1].items,
  frameworks: skillAreas[2].items,
  tools: skillAreas[3].items,
  areas: skillAreas.map((area) => ({
    ...area,
    evidence: area.evidence.map((proof) => ({
      tech: proof.tech,
      records: proof.ids.map((id) => {
        const item = get(id);
        return { id, title: item.title, href: item.route };
      }),
    })),
  })),
  proven: skillAreas.map((area) => ({ area: area.area, used: provenLine(area.evidence, 2) })),
  coursework: ["coursework-math", "coursework-computing"].map((id) => {
    const item = get(id);
    return { group: item.title, items: item.courses ?? [] };
  }),
};

export type FieldNote = {
  slug: string;
  kicker: string;
  title: string;
  date: string;
  dateISO: string;
  dek: string;
  image: string;
  body: string[];
  source: {
    publication: string;
    label: string;
    url: string;
    date: string;
    quote?: string;
    iframe?: boolean;
  };
  prototype?: {
    label: string;
    url: string;
  };
  related: Related[];
};

export const fieldNotes: FieldNote[] = ["note-carbon-markets-kenya", "note-afrotech-2025"].map((id) => {
  const item = get(id);
  if (!item.note) throw new Error(`content: ${id} is not a field note`);
  return {
    slug: item.note.slug,
    kicker: item.kicker ?? "",
    title: item.title,
    date: item.dates ?? "",
    dateISO: item.dateISO ?? "",
    dek: item.summary,
    image: item.note.image,
    body: item.body ?? [],
    source: item.note.source,
    prototype: item.note.prototype,
    related: relatedOf(item),
  };
});

export type ResearchItem = {
  id: string;
  slug: string;
  title: string;
  kicker: string;
  dates: string;
  place?: string;
  summary: string;
  pages: Page[];
  stack: string[];
  links: Link[];
  photos: { src: string; alt: string }[];
  related: Related[];
  open: string[];
};

export const research: ResearchItem[] = order.researchShelf.map((id) => {
  const item = get(id);
  return {
    id: item.id,
    slug: item.id,
    title: item.fullTitle ?? item.title,
    kicker: item.kicker ?? "",
    dates: item.dates ?? "",
    place: item.place,
    summary: item.summary,
    pages: item.pages ?? [],
    stack: item.stack ?? [],
    links: item.links ?? [],
    photos: item.photos ?? [],
    related: relatedOf(item),
    open: item.open ?? [],
  };
});

export const places = order.places.map((id) => {
  const item = get(id);
  if (!item.geo) throw new Error(`content: ${id} is not a place`);
  return {
    id: item.id,
    name: item.title,
    chapters: item.geo.chapters.map((chapter) => ({
      title: chapter.title,
      paragraphs: chapter.paragraphs,
      related: (chapter.relatedIds ?? []).map((other) => get(other)).filter((other) => other.route).map((other) => ({ id: other.id, title: other.title, href: other.route as string })),
    })),
  };
});

export const directory: Link[] = order.directory.flatMap((id) => get(id).links ?? []);

export const now: string[] = get("now").body ?? [];
