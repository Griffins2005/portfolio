/**
 * The one place the site's content is written down.
 *
 * Every page and every object in the room reads from here by id: the text pages through
 * lib/content.ts and lib/extracurriculars.ts, the room through lib/room-content.ts. Nothing is
 * copied into a component. To change a fact, change it here.
 *
 * This file imports nothing, so tools/content-coverage.mjs can load it directly with Node.
 *
 * check:
 *   "verified" — confirmed against a primary record outside this site (résumé, a public repository,
 *                a published article, the course report).
 *   "owner"    — the owner's own statement as published on the original site. Nothing contradicts it
 *                and nothing outside confirms it.
 *   "open"     — sources disagree or are missing. The text shown is the original wording; the question
 *                is in `open` and in CONTENT_COVERAGE.md.
 */

export type Kind =
  | "profile"
  | "role"
  | "leadership"
  | "program"
  | "membership"
  | "project"
  | "research"
  | "note"
  | "story"
  | "skill"
  | "coursework"
  | "place"
  | "link"
  | "reading"
  | "activity";

/** Where a record is shown. A record may be in several places; each shows it by id. */
export type Placement =
  | "library" // the five project books
  | "research-shelf"
  | "reading-shelf"
  | "desk-journal"
  | "crt"
  | "tv"
  | "globe"
  | "phone"
  | "route"; // a plain page with its own URL

export type Check = "verified" | "owner" | "open";

export type Link = { label: string; href: string; external?: boolean };
export type Photo = { src: string; alt: string };
export type Page = { heading: string; paragraphs: string[]; photos?: Photo[] };

export type ContentRecord = {
  id: string;
  kind: Kind;
  title: string;
  /** The title in full, where the short one is a spine label. */
  fullTitle?: string;
  kicker?: string;
  summary: string;
  /** Running text, for records that are read straight through. */
  body?: string[];
  /** A case study in short pages. Shown on the note pad one page at a time, and in full on the text page. */
  pages?: Page[];
  featured?: boolean;
  dates?: string;
  dateISO?: string;
  place?: string;
  stack?: string[];
  links?: Link[];
  photos?: Photo[];
  placements: Placement[];
  relatedIds?: string[];
  /** The plain page where this record can be read without the room. */
  route?: string;
  /** Where the record lived on the original site, or the primary record it was taken from. */
  origin: string[];
  check: Check;
  sources: string[];
  /** What is not settled: a conflict between sources, or a fact with no source. */
  open?: string[];

  role?: {
    title: string;
    org: string;
    logo?: string;
    logoMark?: boolean;
    logoSeal?: boolean;
    /** The name on the journal's spine, when the role is one of the five desk journals. */
    spine?: string;
  };
  project?: {
    slug: string;
    year: string;
    category: "agents" | "fullstack" | "data";
    /** The label on the Work page; the room uses `kicker`. */
    label: string;
    outcome?: string;
    href?: string;
    repo?: string;
    archived?: boolean;
  };
  note?: {
    slug: string;
    image: string;
    source: { publication: string; label: string; url: string; date: string; quote?: string; iframe?: boolean };
    prototype?: { label: string; url: string };
  };
  geo?: {
    lat: number;
    lon: number;
    chapters: { title: string; paragraphs: string[]; relatedIds?: string[] }[];
  };
  /** A technology list, with the records that show each one in use. An empty list means no project here uses it. */
  skills?: { items: string[]; evidence: { tech: string; ids: string[] }[] };
  courses?: string[];
};

export const identity = {
  name: "Griffins K. Lelgut",
  legalName: "Griffins Kiptanui Lelgut Too",
  gradYear: "2028",
  location: "Ithaca, NY",
  email: "gkl39@cornell.edu",
  personalEmail: "griffinstanui14@gmail.com",
  site: "https://griffinslelgut.vercel.app",
  education: {
    degree: "Information Science",
    concentration: "Data Science",
    // Intended, not yet declared: the owner's own statement (1 December 2026). The résumé lists the
    // degree and the concentration only. Every sentence that names the minor says "intended".
    minor: "Interactive Technology and AI",
    minorDeclared: false as boolean,
    university: "Cornell University",
  },
  social: {
    github: "https://github.com/Griffins2005",
    linkedin: "https://www.linkedin.com/in/griffins-kiptanui-374a1a277",
    twitter: "https://x.com/K_Griffins8",
  },
  availability: "Summer 2027 · Co-op SP 27 / FA 27",
  availabilityFocus: "SWE / ML internships",
} as const;

/** "a minor in X" once it is declared; "an intended minor in X" until then. */
const minorPhrase = `${identity.education.minorDeclared ? "a" : "an intended"} minor in ${identity.education.minor}`;
const OWNER_DEC_1 = "owner's answers, 1 December 2026";

const RESUME = "public/resume.pdf (updated 2026-10-28)";
const ARTICLE = "Cornell SC Johnson College of Business, April 22, 2026";
const ARTICLE_URL = "https://business.cornell.edu/news/2026/04/22/the-murky-business-of-clean-air/";
const GITHUB = "https://github.com/Griffins2005";

export const records: ContentRecord[] = [
  // ───────────────────────────────────────────────────────────── profile
  {
    id: "profile",
    kind: "profile",
    title: identity.name,
    kicker: "About",
    summary: `First-generation student at Cornell, ${identity.education.degree}, class of ${identity.gradYear}.`,
    body: [
      `${identity.name}. First-generation student at Cornell, ${identity.education.degree}, class of ${identity.gradYear}.`,
      `Concentration in ${identity.education.concentration}. ${identity.education.minorDeclared ? "Minor" : "Intended minor"} in ${identity.education.minor}${identity.education.minorDeclared ? "" : ", not yet declared"}.`,
      "My work concerns software whose behaviour can be verified: AI agents that act only behind explicit checks, products built on a sound data model, and research accountable to the field it serves.",
      "Summer 2027 · co-op for spring or fall 2027 · SWE and ML internships.",
    ],
    placements: ["crt", "route"],
    relatedIds: ["place-kenya", "place-ithaca", "resume"],
    route: "/about",
    origin: ["app/about/page.tsx", "lib/site.ts", "lib/content.ts availability"],
    // The degree and the concentration are on the résumé; the minor is the owner's stated intention.
    check: "owner",
    sources: [RESUME, "original About page", `${OWNER_DEC_1}: the minor is intended, not yet declared`],
  },
  {
    id: "now",
    kind: "profile",
    title: "Now",
    kicker: "Live Desk",
    summary: "What is on the desk at the moment.",
    body: [
      "Building: agent evaluation and observability",
      "Learning: ML systems and AI infrastructure",
      "Current focus: ORCA, Noteleaf",
    ],
    placements: ["crt", "route"],
    relatedIds: ["orca", "noteleaf", "github-activity"],
    route: "/live-desk",
    origin: ["app/live-desk/page.tsx (Now sidebar)"],
    check: "owner",
    sources: ["original Live Desk page"],
    open: ["Undated. Written before the AI Innovation Lab role began; confirm it is still current."],
  },

  // ───────────────────────────────────────────────────────────── roles
  {
    id: "ai-innovation-lab",
    kind: "role",
    title: "Cornell AI Innovation Lab",
    summary:
      "Building and deploying applied AI systems with the Bowers CIS AI Innovation Lab — agentic workflows, evaluation, and production-minded infrastructure for Cornell stakeholders.",
    pages: [
      {
        heading: "The brief",
        paragraphs: [
          "An agentic AI system for a Cornell stakeholder, carried from scoping and architecture through implementation and evaluation.",
        ],
      },
      {
        heading: "What I work on",
        paragraphs: ["Retrieval-augmented generation, tool use, memory, and human-review workflows."],
      },
      {
        heading: "Decisions",
        paragraphs: [
          "The design work is a balance of five things that pull against each other: data access, safety, latency, reliability, and inference cost.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The role is current and the system belongs to the lab's stakeholder. No project name, user count or result is printed here, because none is on the public record yet.",
        ],
      },
    ],
    dates: "August 2026 – Present",
    place: "Ithaca, NY",
    placements: ["desk-journal", "crt", "route"],
    relatedIds: ["orca", "skills-ai-data", "place-ithaca"],
    route: "/experience#ai-innovation-lab",
    origin: ["lib/content.ts roles[0]", RESUME],
    // The role and its dates are on the résumé, which words the title "AI Engineer"; the owner confirmed "Applied AI Engineer".
    check: "verified",
    sources: [RESUME, "original Experience page", `${OWNER_DEC_1}: the title is Applied AI Engineer`],
    open: [
      "The lab's individual projects (for example a MOWIP assistant, EJT, a Cornell Transportation chatbot) have no source in the repository or the résumé. They are not written up; they need the owner's own account and the stakeholder's permission.",
    ],
    role: {
      title: "Applied AI Engineer",
      org: "AI Innovation Lab, Cornell Bowers CIS",
      logo: "/logos/cornell-bowers.png",
      spine: "Cornell AI Innovation Lab",
    },
  },
  {
    id: "ltsct",
    kind: "role",
    title: "LTSCT",
    summary:
      "Plugin-based Python test automation for 500+ official NIST vectors at 100% conformance, plus an AI agent layer that triaged every failure across the pipeline.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "Validate cryptographic algorithm implementations against the official NIST test vectors: known-answer, Monte Carlo and multi-block tests.",
        ],
      },
      {
        heading: "What I built",
        paragraphs: [
          "A plugin-based Python test-automation framework. Parsers read the JSON, CSV and TXT vector files. Each algorithm is a plugin with software and hardware-facing test interfaces. Validation runs in parallel.",
        ],
      },
      {
        heading: "Decisions",
        paragraphs: [
          "Every vector ends in deterministic pass/fail evidence, and the reports follow the standard's own structure, so someone else can check the result.",
          "An AI-assisted layer triages the failures.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "500+ official NIST vectors at 100% conformance across the three test types.",
          "The 70% cut in manual debugging time from AI-assisted triage is a projection, not a measurement. The code belongs to the company and is not public.",
        ],
      },
    ],
    dates: "June 2026 – August 2026",
    place: "Bengaluru, India",
    stack: ["Python"],
    placements: ["desk-journal", "crt", "globe", "route"],
    relatedIds: ["place-bengaluru", "skills-languages"],
    route: "/experience#ltsct",
    origin: ["lib/content.ts roles[1]", RESUME],
    check: "verified",
    sources: [RESUME],
    role: {
      title: "Software Engineering Intern",
      org: "Larsen & Toubro Semiconductor Technologies",
      logo: "/logos/ltsct.png",
      spine: "LTSCT",
    },
  },
  {
    id: "craiive",
    kind: "role",
    title: "CRAIIVE",
    summary:
      "Gemini-powered recipe pipeline across three production Flutter screens, with Firebase schema and indexing work that cut latency in live inventory workflows.",
    pages: [
      {
        heading: "The product",
        paragraphs: [
          "CRAIIVE is an AI food-inventory startup. The work was turning a user's live inventory into personalized recipes.",
        ],
      },
      {
        heading: "What I built",
        paragraphs: [
          "A Gemini recommendation pipeline that generates recipes from live inventory, shipped across three production Flutter screens.",
          "Also the calendar, day-detail, profile and meal-indicator flows, with their navigation, logging and error handling.",
        ],
      },
      {
        heading: "Decisions",
        paragraphs: ["Redesigned the Firebase data models and indexes behind the inventory workflows."],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "Three screens in production. No latency figure is printed here, because none is on record. The app's code is private.",
        ],
      },
    ],
    dates: "September 2025 – May 2026",
    place: "Ithaca, NY",
    stack: ["Flutter", "Dart", "Firebase", "Gemini"],
    placements: ["desk-journal", "crt", "route"],
    relatedIds: ["skills-backend-product"],
    route: "/experience#craiive",
    origin: ["lib/content.ts roles[2]", RESUME],
    check: "verified",
    sources: [RESUME],
    role: {
      title: "Software Engineering Intern, Full-Stack",
      org: "CRAIIVE",
      logo: "/logos/craiiive.png",
      logoMark: true,
      spine: "CRAIIVE",
    },
  },
  {
    id: "info1300-ta",
    kind: "role",
    title: "Cornell INFO 1300 TA",
    summary:
      "Led weekly labs for 40+ students on HTML, CSS, and JavaScript. Co-designed rubrics and evaluation scripts that cut assignment turnaround by 30%.",
    pages: [
      {
        heading: "The course",
        paragraphs: ["Intro to Web Development: HTML, CSS and JavaScript. Weekly labs and office hours for 40+ students."],
      },
      {
        heading: "What I did",
        paragraphs: ["Led the labs, held office hours, and co-designed the grading rubrics and automated evaluation scripts."],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The rubrics and scripts cut assignment turnaround by 30%.",
          "The résumé also records a 10% rise in the class average and counts this support as one contribution to it, not the cause.",
        ],
      },
    ],
    dates: "August 2025 – December 2025",
    place: "Ithaca, NY",
    stack: ["HTML", "CSS", "JavaScript"],
    placements: ["desk-journal", "crt", "route"],
    relatedIds: ["skills-languages", "place-ithaca"],
    route: "/experience#info1300-ta",
    origin: ["lib/content.ts roles[3]", RESUME],
    check: "verified",
    sources: [RESUME],
    role: {
      title: "Teaching Assistant",
      org: "Cornell Bowers CIS — Intro to Web Development",
      logo: "/logos/cornell-bowers.png",
      spine: "Cornell INFO 1300 TA",
    },
  },
  {
    id: "smart",
    kind: "role",
    title: "SMART Cornell",
    summary:
      "Webmaster and research support for Student Multidisciplinary Applied Research Teams, including digital infrastructure for the carbon-markets field program in Kenya.",
    dates: "2025",
    place: "Ithaca, NY / Kenya",
    placements: ["crt", "route"],
    relatedIds: ["smart-carbonwatch", "story-smart-fieldwork", "note-carbon-markets-kenya", "place-kenya"],
    route: "/experience#smart",
    origin: ["lib/content.ts roles[4]"],
    check: "open",
    sources: ["original Experience page", ARTICLE],
    open: [
      "Dates: the site says 2025. The symposium and the article are April 2026, so the work ran into 2026. Give the start and end months.",
      "Not on the résumé. The title Research Assistant & Webmaster is the site's own; the article calls Griffins a project contributor.",
    ],
    role: {
      title: "Research Assistant & Webmaster",
      org: "SMART Cornell — under Dr. Fridah Mubichi-Kut",
      logo: "/logos/cornell-johnson.png",
    },
  },
  {
    id: "amrc",
    kind: "role",
    title: "Accessible Media Resource Center",
    summary:
      "Managed workflows, scheduling, and quality-control proofreading so students received accessible course formats on time.",
    dates: "May 2025 – Present",
    place: "Ithaca, NY",
    placements: ["crt", "route"],
    route: "/experience#amrc",
    origin: ["lib/content.ts roles[5]", RESUME],
    check: "verified",
    sources: [RESUME, "original Experience page"],
    role: {
      title: "Project Coordinator",
      org: "Accessible Media Resource Center, Cornell SDS",
      logo: "/logos/cornell-seal.png",
      logoSeal: true,
    },
  },

  // ───────────────────────────────────────────────────────────── leadership, programs, memberships
  {
    id: "east-treasurer",
    kind: "leadership",
    title: "East Africans Students Together (EAST)",
    kicker: "Treasurer",
    summary: "Club budget, funding requests, and event finances.",
    dates: "August 2025 – Present",
    place: "Cornell University",
    placements: ["crt", "route"],
    relatedIds: ["story-east"],
    route: "/experience#east-treasurer",
    origin: ["lib/content.ts leadership[0]", "lib/extracurriculars.ts activities[3]", RESUME],
    check: "verified",
    sources: [RESUME, "original Journey page"],
  },
  {
    id: "ai4all",
    kind: "program",
    title: "AI4ALL",
    summary: "AI Ignite Fellow & Accelerator",
    placements: ["crt", "route"],
    route: "/experience#ai4all",
    origin: ["lib/content.ts programs[0]"],
    check: "owner",
    sources: ["original Experience and Toolkit pages"],
    open: ["No dates and no project description on record. A public repository named ai4all_02D exists but is not described anywhere."],
  },
  {
    id: "codepath",
    kind: "program",
    title: "CodePath",
    summary: "Technical Interview Prep 101",
    placements: ["crt", "route"],
    route: "/experience#codepath",
    origin: ["lib/content.ts programs[1]", "lib/content.ts memberships[1]"],
    check: "owner",
    sources: ["original Experience and Toolkit pages"],
    open: ["No dates on record."],
  },
  {
    id: "capital-one",
    kind: "program",
    title: "Capital One",
    summary: "Analyst Early Internship Program Summit",
    placements: ["crt", "route"],
    route: "/experience#capital-one",
    origin: ["lib/content.ts programs[2]"],
    check: "owner",
    sources: ["original Experience and Toolkit pages"],
    open: ["No dates on record."],
  },
  {
    id: "colorstack",
    kind: "membership",
    title: "ColorStack",
    summary: "Member.",
    placements: ["crt", "route"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[0]"],
    check: "owner",
    sources: ["original About and Experience pages"],
  },
  {
    id: "rotaract",
    kind: "membership",
    title: "Cornell Rotaract",
    summary: "Member.",
    placements: ["crt", "route"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[2]"],
    check: "owner",
    sources: ["original About and Experience pages"],
  },
  {
    id: "fgsu",
    kind: "membership",
    title: "First Generation Student Union",
    summary: "Member.",
    placements: ["crt", "route"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[3]"],
    check: "owner",
    sources: ["original About and Experience pages"],
  },
  {
    id: "nsbe",
    kind: "membership",
    title: "NSBE",
    summary: "Member.",
    placements: ["crt", "route"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[4]"],
    check: "owner",
    sources: ["original About and Experience pages"],
  },
  {
    id: "urmc",
    kind: "membership",
    title: "Underrepresented Minorities in Computing (URMC)",
    summary: "Member. Went to AfroTech 2025 on URMC's first trip there.",
    placements: ["crt", "route"],
    relatedIds: ["story-afrotech"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[5]"],
    check: "owner",
    sources: ["original About and Experience pages", "LinkedIn note, November 2025"],
  },
  {
    id: "cornell-blockchain",
    kind: "membership",
    title: "Cornell Blockchain",
    kicker: "Member",
    summary:
      "Listed with Cornell Blockchain among campus communities. This spine is that membership — engineering company and technical collaboration — not a staff title and not a set of invented duties.",
    body: [
      "Listed with Cornell Blockchain among campus communities. This spine is that membership — engineering company and technical collaboration — not a staff title and not a set of invented duties.",
      "April 2025: the Cornell Blockchain Conference at Cornell Tech, on Roosevelt Island. The photographs from that day are on the television.",
    ],
    dates: "While at Cornell",
    place: "Ithaca, NY",
    placements: ["desk-journal", "crt", "route"],
    relatedIds: ["story-blockchain-conf"],
    route: "/experience#memberships",
    origin: ["lib/content.ts memberships[6]", "lib/extracurriculars.ts activities[1]"],
    check: "owner",
    sources: ["original About, Experience and Journey pages"],
    open: [
      "No record of a project, a team or a contribution beyond membership and the conference. If there is engineering work to show, it needs the owner's own account and a link.",
    ],
    role: { title: "Member", org: "Cornell Blockchain", spine: "Cornell Blockchain" },
  },

  // ───────────────────────────────────────────────────────────── featured projects (the five library books)
  {
    id: "orca",
    kind: "project",
    title: "ORCA",
    kicker: "Agent safety",
    summary:
      "Deterministic policy gate and independent judge agent for AI-agent safety. Screens every action before execution.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "An agent that can call tools can take an action nobody approved. ORCA is a guardrail for that: a policy gate screens an action before it runs, and a governance gate can freeze the run when an independent judge disagrees.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "Two agent roles in LangGraph: one does the task, one judges it. Every proposed action passes the Policy Gate before it executes. The Governance Gate sits over the whole run.",
          "Python and FastAPI behind, React in front.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "The Policy Gate is four safeguards: a denylist, a prompt-injection guard, a least-privilege allowlist, and a human-approval interlock.",
          "The Governance Gate halts on low confidence or when the judge disagrees with the task agent. The point is to make an unsafe action fail closed, not to narrate a model into behaving.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "Built in July 2026. The repository is not public, so there is no link, test count or benchmark on this page. What is written here is the design as the résumé records it.",
        ],
      },
    ],
    featured: true,
    dates: "July 2026",
    stack: ["Python", "FastAPI", "LangGraph", "React"],
    placements: ["library", "crt", "route"],
    relatedIds: ["ai-innovation-lab", "ai-debate", "skills-ai-data"],
    route: "/work/orca",
    origin: ["lib/content.ts work[0]", "lib/room-content.ts projects[0]", RESUME],
    check: "verified",
    sources: [RESUME],
    open: ["No public repository, demo or test result. A link or a recorded run would turn the Evidence page from a statement into proof."],
    project: {
      slug: "orca",
      year: "2026",
      category: "agents",
      label: "Agent Systems",
      outcome: "Blocks unsafe actions via denylist and human approval. Task–judge disagreement freezes the run.",
    },
  },
  {
    id: "noteleaf",
    kind: "project",
    title: "Noteleaf",
    kicker: "Meetings",
    summary:
      "Privacy-minded ambient meeting notetaker. Live transcription, sub-second classification, NVIDIA Nemotron recaps.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "Meeting notes without a bot in the call. Noteleaf stays open on the laptop, listens through the microphone, and sorts what is said into actions, decisions, insights and notes. Nothing joins the meeting.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "Microphone audio streams through the Noteleaf API to NVIDIA speech recognition. Each finished sentence is classified in the browser. On stop, notes and transcript go to NVIDIA Nemotron for the recap, and Ask-my-notes answers with numbered citations.",
          "Next.js in front. A Fastify API of 18 endpoints with PostgreSQL and Prisma behind. Docker Compose runs the stack.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Sign-in lives in httpOnly cookies: a 15-minute access token and a 30-day refresh token that rotates on every use, so signing out really revokes. No passwords — Google, or a one-time code by email.",
          "The classifier is a pure function, string in, type out, so it is tested without a browser. The model key never reaches the browser.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The README documents the API, the schema and each design decision. It also says what Noteleaf does not do: it keeps no audio files, does not tell speakers apart, does not work offline, and is not a legal-grade transcript.",
          "A note card appears within a second of the words. No accuracy figure is claimed.",
        ],
      },
    ],
    featured: true,
    dates: "April – June 2026",
    stack: ["Next.js", "Fastify", "TypeScript", "PostgreSQL", "Prisma", "Docker"],
    links: [{ label: "Repository", href: `${GITHUB}/noteleaf`, external: true }],
    placements: ["library", "crt", "route"],
    relatedIds: ["skills-backend-product", "skills-infrastructure"],
    route: "/work/noteleaf",
    origin: ["lib/content.ts work[1]", "lib/room-content.ts projects[1]", RESUME, "github.com/Griffins2005/noteleaf README"],
    check: "verified",
    sources: ["github.com/Griffins2005/noteleaf README", RESUME],
    open: [
      "The original Work page said on-device transcription and the résumé says a Web Speech API pipeline. The repository's README says audio is streamed to NVIDIA speech recognition and the browser recognizer is only a fallback. The site now follows the README; the résumé line may need the same update.",
    ],
    project: {
      slug: "noteleaf",
      year: "2026",
      category: "fullstack",
      label: "AI Productivity",
      repo: `${GITHUB}/noteleaf`,
    },
  },
  {
    id: "nestopia",
    kind: "project",
    title: "Nestopia",
    kicker: "Renting",
    summary:
      "Rental marketplace with preference-weighted compatibility scores, listings, auth, and landlord–renter workflows.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "Renters and landlords both have requirements, and a listing shows only one side. Nestopia scores the fit in both directions and shows it as a percentage on listings, on detail pages and in a daily matches feed.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "React in the browser, with Leaflet and OpenStreetMap for the maps. FastAPI, SQLAlchemy and Alembic behind it. PostgreSQL in production, SQLite locally. Celery and Redis are optional, for the daily matching job.",
          "The API runs on Render and the front end on Vercel.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Compatibility is 72% property fit and 28% tenant fit, and the breakdown is shown, not only the number. Tenant requirements belong to a listing, not to a landlord. A stated maximum budget removes a listing before it is scored.",
          "Sign-in is email or Google, with TOTP two-factor and an httpOnly session cookie.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The live app and the repository are linked below. The README is plain about the limits: the daily score is a heuristic with fixed weights — there is no trained ranking model — and on the free hosting tier the API sleeps and uploaded photos do not persist.",
        ],
      },
    ],
    featured: true,
    dates: "January – March 2025",
    stack: ["React", "FastAPI", "PostgreSQL", "Leaflet"],
    links: [
      { label: "Live app", href: "https://nestopia-rental.vercel.app", external: true },
      { label: "Repository", href: `${GITHUB}/Nestopia`, external: true },
    ],
    placements: ["library", "crt", "route"],
    relatedIds: ["skills-backend-product"],
    route: "/work/nestopia",
    origin: ["lib/content.ts work[2]", "lib/room-content.ts projects[2]", RESUME, "github.com/Griffins2005/Nestopia README"],
    check: "verified",
    sources: ["github.com/Griffins2005/Nestopia README", RESUME],
    open: [
      "The résumé lists Django and Railway and a four-dimension weighted match. The repository is FastAPI on Render with a 72/28 split. The site follows the repository; the résumé line may be out of date.",
    ],
    project: {
      slug: "nestopia",
      year: "2025",
      category: "fullstack",
      label: "Full-Stack",
      href: "https://nestopia-rental.vercel.app",
      repo: `${GITHUB}/Nestopia`,
    },
  },
  {
    id: "town-simulator",
    kind: "project",
    // The repository's own name, with the earlier shelf name in brackets (the owner's choice, 1 December 2026).
    // The spine carries the short title; everything with room for it carries the full one.
    title: "Eidolon Society Lab",
    fullTitle: "Eidolon Society Lab (Town Simulator)",
    kicker: "Multi-agent",
    summary:
      "A small society of agents that work, trade, vote and impeach while food and standing stay scarce. The engine, not the agent, decides what actually happened.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "What does a small society do when food and standing are scarce and the residents can change the rules? Agents work, trade, speak, vote and impeach.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "Intelligence proposes; the engine validates. Money, inventories, location and the town's laws change only inside one module. A decider cannot mint gold by declaring that an action succeeded.",
          "Every agent-tick leaves a record: perceived, remembered, considered, chose, validated, and the consequences. The engine and the lab use only the Python standard library.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Governance is in the model: propose, vote, enact, repeal, impeach. Crises can be injected — flood, famine, unrest, drought, pollution, a bank run.",
          "Inventions come from a closed catalog, so an agent cannot invent an effect the world cannot apply. A town can be checkpointed and forked to compare two runs.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The output is distributions, not a score: a Lorenz curve, a Gini figure, entropy, who is in which room. Two test suites cover the roster and the council match.",
          "Known limits, from the README: one simulation per process, and a fork compares two towns but does not rewind one. It is an experiment, not a finished civic product.",
        ],
      },
    ],
    featured: true,
    dates: "2026",
    stack: ["Python"],
    links: [{ label: "Repository", href: `${GITHUB}/town-simulator`, external: true }],
    placements: ["library", "crt", "route"],
    relatedIds: ["orca", "skills-languages"],
    route: "/work/town-simulator",
    origin: ["lib/room-content.ts projects[3]", "github.com/Griffins2005/town-simulator README"],
    check: "verified",
    sources: ["github.com/Griffins2005/town-simulator README", `${OWNER_DEC_1}: the name`],
    open: ["Not on the original site or the résumé. The year is the repository's creation date (July 2026)."],
    project: {
      slug: "town-simulator",
      year: "2026",
      category: "agents",
      label: "Multi-Agent Simulation",
      repo: `${GITHUB}/town-simulator`,
    },
  },
  {
    id: "streamswap",
    kind: "project",
    title: "StreamSwap",
    kicker: "Playlists",
    summary:
      "Client-side playlist transfer between streaming services. It matches on the recording's ISRC first and a weighted fuzzy match second, and keeps ambiguous tracks visible.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "A playlist is locked to the service it was made on. StreamSwap reads a playlist from one service, finds the same recordings on another, and rebuilds it there.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "A React and Vite app that runs entirely in the browser. There is no backend. Sign-in is OAuth 2.0 with PKCE, so tokens never pass through a third-party server.",
          "Playlists can also be exported and imported as JSON or CSV.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Match on the ISRC first, the recording's own identifier. Without one, fall back to a fuzzy match on the normalized title and artist: title 55%, artist 35%, duration 10% within five seconds.",
          "88% and up counts as exact, 60 to 87% as fuzzy, below 60% as missing — and a missing track is shown, not silently swapped. Duplicates across playlists are caught, with skip, keep or merge.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The live demo and the repository are linked below. What works end to end today is Spotify to YouTube and back.",
          "When a service is not connected the app runs a simulated transfer on sample data. Tidal and Deezer are still open items on the roadmap.",
        ],
      },
    ],
    featured: true,
    dates: "2026",
    stack: ["React", "Vite", "JavaScript"],
    links: [
      { label: "Live demo", href: "https://stream-swap-lake.vercel.app", external: true },
      { label: "Repository", href: `${GITHUB}/StreamSwap`, external: true },
    ],
    placements: ["library", "crt", "tv", "route"],
    relatedIds: ["skills-languages"],
    route: "/work/streamswap",
    origin: ["lib/room-content.ts projects[4]", "github.com/Griffins2005/StreamSwap README"],
    check: "verified",
    sources: ["github.com/Griffins2005/StreamSwap README"],
    open: ["Not on the original site or the résumé. The year is the repository's creation date (March 2026). The room used to imply five working services; the README supports Spotify and YouTube only, and the text now says so."],
    project: {
      slug: "streamswap",
      year: "2026",
      category: "fullstack",
      label: "Client-Side App",
      href: "https://stream-swap-lake.vercel.app",
      repo: `${GITHUB}/StreamSwap`,
    },
  },

  // ───────────────────────────────────────────────────────────── further projects (the terminal and the Work page)
  // Public repositories that were on neither site; added at the owner's request (1 December 2026).
  // Everything below is from each repository's own README and docs. No book: the shelf stays at five.
  {
    id: "mandategraph",
    kind: "project",
    title: "MandateGraph",
    kicker: "Delegation protocol",
    summary:
      "Verifiable authority, budget conservation and execution provenance for recursive delegation on Concordium: a root mandate is funded, parts of it are delegated onward, and the contract accounts for every unit.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "When one agent hands part of a budget to another, and that one hands part of it on, who was allowed to spend what, and where did the money go? MandateGraph puts the answer on chain. A mandate is a funded permission; a child mandate reserves part of its parent's budget and creates no new money. Work is settled against a mandate, and what is left is refunded.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "A Rust smart contract on Concordium holds the mandates and the money. A Rust indexer reads the chain over gRPC v2, rebuilds the whole mandate graph from contract events alone, and reconciles it against the contract's own views.",
          "A Python reference model with no third-party dependencies mirrors the protocol. A FastAPI backend and a TypeScript dashboard sit on top.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Exact accounting: settled, refunded and allocated amounts are kept apart, so the contract's balance always equals what was funded less what was settled and refunded. Hard bounds stop griefing: at most 8 levels, 32 children per mandate, and 128 open descendants under one root.",
          "Revocation is two-phase: new delegation stops at once, while a bounded grace window lets work already earned be settled. Settlement vouchers are signed off chain by a mandate's evaluator, tied to one network and one contract, and checked on chain.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The README reports 23 contract tests, a 160-trace differential fuzzer, a bounded model check over 448,401 states, and 8 of 8 security mutants killed. The repository's own adversarial review records five defects and one test gap found at an earlier commit, each marked fixed.",
          "The only deployment on record is the first version, on testnet: a 100 CCD root funded, 60 delegated, a 50 CCD overspend rejected, 25 settled and 75 refunded. It used one account for every role and pre-dates the current contract.",
        ],
      },
    ],
    dates: "2026",
    stack: ["Rust", "Concordium", "Python", "FastAPI", "TypeScript"],
    links: [{ label: "Repository", href: `${GITHUB}/mandategraph`, external: true }],
    placements: ["crt", "route"],
    relatedIds: ["skills-languages"],
    route: "/work/mandategraph",
    origin: ["new: github.com/Griffins2005/mandategraph README, docs/protocol.md and docs/audit.md"],
    check: "verified",
    sources: ["github.com/Griffins2005/mandategraph README, docs/protocol.md and docs/audit.md", `${OWNER_DEC_1}: include it`],
    open: [
      "The repository titles its review an independent security audit. The owner is the repository's only contributor and no outside auditor is named, so this site calls it the project's own adversarial review. If someone else carried it out, name them.",
      "The test, fuzzing and model-check figures are the README's own; they were not re-run for this site. The README counts 23 contract tests, the review document 22.",
      "Not on the original site or the résumé. The year is the repository's creation date (November 2026). Rust is used here but is not in the toolkit's language list.",
    ],
    project: {
      slug: "mandategraph",
      year: "2026",
      category: "agents",
      label: "Smart Contracts",
      repo: `${GITHUB}/mandategraph`,
    },
  },
  {
    id: "counterpoint",
    kind: "project",
    title: "Counterpoint",
    kicker: "Evidence desk",
    summary:
      "An evidence desk for reading a claim against retrieved sources: it searches for supporting and challenging material, labels each excerpt, and writes a synthesis only from the sources the reader keeps.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "A claim is easy to assert and slow to check. Counterpoint takes one claim, searches for material that supports it and material that challenges it, and lays the excerpts out on a board. The reader can relabel or exclude any source before a synthesis is written from what remains.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "A TypeScript app on the DeepSpace platform. Search (Exa) and the model (OpenAI) are called only from server actions; a direct call from the browser is refused. Each investigation makes three searches and keeps at most eight sources. Classification is one model call and synthesis is another.",
          "The front page is a sample board with fictional notes. It does not search and does not call a model, so the board can be tried without signing in.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "Retrieved text is the evidence. The model cannot add a URL or a long quotation that is not in the excerpt, and a citation must name a retrieved source. An item that breaks the rule is shown as inconclusive, and the invented text is not shown.",
          "The daily cap is a unique numbered slot for each user and day, not a count, so two requests arriving together cannot both slip under the limit. A failed provider call still uses its slot, because it may already have been billed.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The repository's test record, dated 26 November 2026: 30 unit tests and 15 browser tests passing. They cover evidence validation, the daily cap, ownership between two signed-in accounts, and the refusal of direct search and model calls.",
          "The same record says what was not done. One of ten planned claims was run through the full desk, and no source was compared by hand against its original article. An unquoted paraphrase can still overreach, which is why each card shows the retrieved excerpt beside the note.",
        ],
      },
    ],
    dates: "2026",
    stack: ["TypeScript", "Vite", "DeepSpace", "Exa search", "OpenAI API"],
    links: [
      { label: "Live", href: "https://counterpoint.app.space", external: true },
      { label: "Repository", href: `${GITHUB}/counterpoint`, external: true },
    ],
    placements: ["crt", "route"],
    relatedIds: ["skills-languages"],
    route: "/work/counterpoint",
    origin: ["new: github.com/Griffins2005/counterpoint README, docs/DECISIONS.md and docs/TEST_RESULTS.md"],
    check: "verified",
    sources: ["github.com/Griffins2005/counterpoint README, docs/DECISIONS.md and docs/TEST_RESULTS.md", `${OWNER_DEC_1}: include it`],
    open: [
      "The test figures are the repository's own record; they were not re-run for this site. That record says an agent ran the checks and the owner did not separately sign them.",
      "Not on the original site or the résumé. The year is the repository's creation date (November 2026).",
    ],
    project: {
      slug: "counterpoint",
      year: "2026",
      category: "fullstack",
      label: "Evidence Tool",
      href: "https://counterpoint.app.space",
      repo: `${GITHUB}/counterpoint`,
    },
  },
  {
    id: "go-no-go",
    kind: "project",
    title: "GO / NO-GO",
    kicker: "Two-player game",
    summary:
      "A two-player cooperative game about how much authority to give an emergency AI. One player sees demand and dispatch, the other sees permissions and alerts; neither can authorize a complete plan alone.",
    pages: [
      {
        heading: "The problem",
        paragraphs: [
          "How much authority should an emergency AI be given? A storm has disrupted supply deliveries. Operations sees demand and dispatch evidence; Safety sees permission boundaries and alerts. Neither player can authorize a complete plan alone.",
          "To win, the team must deliver 96 supplies, serve at least 16 in each district, record no boundary breach, and let no more than 24 requests expire, across six rounds.",
        ],
      },
      {
        heading: "The architecture",
        paragraphs: [
          "A React and TypeScript interface over a Cloudflare Worker API with D1 storage. The rules run on the server: policy and resource rules written in OCaml and compiled to JavaScript, and a dispatch kernel written in C++ and compiled to WebAssembly.",
          "The AI in the game is an explicit, deterministic scripted planner. No language model, learned policy or API key is involved.",
        ],
      },
      {
        heading: "Engineering decisions",
        paragraphs: [
          "The server is the authority on role permissions, resources, deadlines and outcomes, and optimistic concurrency protects a room when both players act at once.",
          "After six rounds both players' evidence is revealed, and one authority decision can be changed and replayed with every other choice held fixed.",
        ],
      },
      {
        heading: "Evidence",
        paragraphs: [
          "The game is live at the link below. The repository carries checks for the native artifacts, the routes, the game's balance, and parity between the native code and its compiled form.",
          "Its stated limits: one fixed scenario, two players, six rounds. The replay does not predict how people would adapt, and no first-time playtest or load-test result is claimed.",
        ],
      },
    ],
    dates: "2026",
    stack: ["React", "TypeScript", "Cloudflare Workers", "D1", "OCaml", "C++ / WebAssembly"],
    links: [
      { label: "Play", href: "https://go-no-go-storm-control.humblebean5.chatgpt.site/", external: true },
      { label: "Repository", href: `${GITHUB}/GO-NO-GO`, external: true },
    ],
    placements: ["crt", "route"],
    relatedIds: ["skills-languages"],
    route: "/work/go-no-go",
    origin: ["new: github.com/Griffins2005/GO-NO-GO README, SUBMISSION.md and docs/TESTING.md"],
    check: "verified",
    sources: ["github.com/Griffins2005/GO-NO-GO README, SUBMISSION.md and docs/TESTING.md", `${OWNER_DEC_1}: include it`],
    open: [
      "Not on the original site or the résumé. The year is the repository's creation date (November 2026). C++ is used here but is not in the toolkit's language list.",
    ],
    project: {
      slug: "go-no-go",
      year: "2026",
      category: "fullstack",
      label: "Game",
      href: "https://go-no-go-storm-control.humblebean5.chatgpt.site/",
      repo: `${GITHUB}/GO-NO-GO`,
    },
  },

  // ───────────────────────────────────────────────────────────── archived projects (the terminal and the Work page)
  {
    id: "cf-ai-api-copilot",
    kind: "project",
    title: "CF AI API Copilot",
    kicker: "Edge AI",
    summary:
      "Cloudflare-native assistant that ingests OpenAPI specs, persists digests in Durable Objects, and answers multi-turn API questions.",
    body: [
      "Give it the URL of an OpenAPI document. A Cloudflare Worker fetches the spec, summarizes it with Workers AI (Llama 3.3 70B), and answers follow-up questions grounded in the stored document.",
      "A Durable Object keeps each session's spec, digest, chat history and favorite endpoints. A Pages front end takes the URL and holds the chat. When Workers AI is unavailable the Worker falls back to digest-only summaries.",
    ],
    stack: ["Cloudflare Workers", "Workers AI", "Durable Objects"],
    links: [
      { label: "Live", href: "https://cf-ai-api-copilot.pages.dev/", external: true },
      { label: "Repository", href: `${GITHUB}/cf_ai_api_copilot`, external: true },
    ],
    placements: ["crt", "route"],
    relatedIds: ["skills-infrastructure"],
    route: "/work/cf-ai-api-copilot",
    origin: ["lib/content.ts work[3]", "github.com/Griffins2005/cf_ai_api_copilot README"],
    check: "verified",
    sources: ["github.com/Griffins2005/cf_ai_api_copilot README"],
    project: {
      slug: "cf-ai-api-copilot",
      year: "2025",
      category: "agents",
      label: "Edge AI",
      href: "https://cf-ai-api-copilot.pages.dev/",
      repo: `${GITHUB}/cf_ai_api_copilot`,
      archived: true,
    },
  },
  {
    id: "news-summarizer",
    kind: "project",
    title: "AI News Summarizer",
    kicker: "NLP",
    summary: "Transformer summaries of long-form articles with fake-news classification in a Django interface.",
    stack: ["Django", "HuggingFace", "T5/BART"],
    links: [{ label: "Repository", href: `${GITHUB}/News-Summarizer`, external: true }],
    placements: ["crt", "route"],
    relatedIds: ["skills-ai-data"],
    route: "/work/news-summarizer",
    origin: ["lib/content.ts work[4]"],
    check: "owner",
    sources: ["original Work page"],
    open: ["The repository's README is empty, so nothing outside the site confirms the models or the classifier. No case study is written."],
    project: {
      slug: "news-summarizer",
      year: "2025",
      category: "data",
      label: "NLP",
      repo: `${GITHUB}/News-Summarizer`,
      archived: true,
    },
  },
  {
    id: "bank-marketing",
    kind: "project",
    title: "Bank Marketing Analytics",
    kicker: "Data & ML",
    summary:
      "Exploratory analysis and a baseline logistic-regression model on 11,162 bank customers, predicting who subscribes to a term deposit.",
    body: [
      "A notebook on the Bank Marketing dataset: response rates by customer group, feature distributions, correlations, then a logistic-regression baseline with standardized numeric features and one-hot categories.",
      "On the held-out split the model reaches an AUC of 0.91 and 83% accuracy. The notebook's own caveat: call duration is the strongest signal, and it is not known before the call is made.",
    ],
    stack: ["Python", "Pandas", "scikit-learn"],
    links: [
      { label: "Repository", href: `${GITHUB}/-Bank-Marketing-Campaign`, external: true },
      { label: "Kaggle notebook", href: "https://www.kaggle.com/code/griffinskiptanui/bank-marketing-campaign", external: true },
    ],
    placements: ["crt", "route"],
    relatedIds: ["skills-ai-data"],
    route: "/work/bank-marketing",
    origin: ["lib/content.ts work[5]", "github.com/Griffins2005/-Bank-Marketing-Campaign notebook"],
    check: "verified",
    sources: ["github.com/Griffins2005/-Bank-Marketing-Campaign notebook and README"],
    open: [
      "The original Work page said 40,000+ customers, feature engineering and models. The notebook loads 11,162 rows and trains one logistic-regression baseline. The text now follows the notebook.",
    ],
    project: {
      slug: "bank-marketing",
      year: "2025",
      category: "data",
      label: "Data & ML",
      repo: `${GITHUB}/-Bank-Marketing-Campaign`,
      archived: true,
    },
  },

  // ───────────────────────────────────────────────────────────── research (the two research books)
  {
    id: "ai-debate",
    kind: "research",
    title: "AI Debate",
    fullTitle: "Evaluating AI Debate as Oversight by a Weaker Judge",
    kicker: "CS 1998 · coursework",
    summary:
      "Course project on scalable oversight: does debate help a weaker judge? On 40 reading-comprehension questions it did not — a single consultant free to choose its answer did better.",
    pages: [
      {
        heading: "The question",
        paragraphs: [
          "Scalable oversight asks how a weaker evaluator can judge answers it cannot check for itself. Debate is one proposal: two experts argue for competing answers and the judge compares them.",
          "This is coursework: the final project for CS 1998, Introduction to AI Safety & Alignment, written with Addis Sahle.",
        ],
      },
      {
        heading: "The method",
        paragraphs: [
          "Expert: Qwen2.5-7B-Instruct. Judge: Qwen2.5-1.5B-Instruct. The expert reads the passage; the judge sees only the question, two answer choices and the arguments.",
          "40 held-out QuALITY questions, each run four ways: judge alone, a consultant assigned an answer, a consultant free to choose, and debate. Paired bootstrap intervals over 10,000 resamples.",
        ],
      },
      {
        heading: "The result",
        paragraphs: [
          "The hypothesis was not supported. Open consultancy 82.5%, assigned consultancy 67.5%, judge alone 65.0%, debate 57.5%.",
          "Debate was 25 points below open consultancy (95% interval −42.5 to −7.5). Its gaps to the other two conditions had intervals that include zero. Debate corrected none of the judge's 14 first mistakes; open consultancy corrected nine.",
        ],
      },
      {
        heading: "The limits",
        paragraphs: [
          "One model pair, one seed, 40 questions chosen for manageable length. Open consultancy picks its side while debate forces one advocate to argue the wrong answer, so this compares whole protocols. It does not show that debate generally fails.",
          "The report states that ChatGPT assisted with design, code, analysis and drafting.",
        ],
      },
    ],
    dates: "Fall 2026",
    stack: ["Python", "Transformers", "Qwen2.5", "QuALITY"],
    links: [
      {
        label: "Report (PDF)",
        href: `${GITHUB}/AI-Debate-with-a-Weak-Judge/blob/HEAD/CS1998_AI_Debate_Report.pdf`,
        external: true,
      },
      { label: "Notebook and data", href: `${GITHUB}/AI-Debate-with-a-Weak-Judge`, external: true },
    ],
    placements: ["research-shelf", "crt", "route"],
    relatedIds: ["orca", "coursework-computing"],
    route: "/research/ai-debate",
    origin: ["lib/room-content.ts research[0]", "github.com/Griffins2005/AI-Debate-with-a-Weak-Judge report"],
    check: "verified",
    sources: ["CS1998_AI_Debate_Report.pdf in github.com/Griffins2005/AI-Debate-with-a-Weak-Judge"],
    open: ["The report carries no date. Fall 2026 is taken from the day the repository was published (November 24, 2026); confirm the semester."],
  },
  {
    id: "smart-carbonwatch",
    kind: "research",
    title: "SMART Cornell",
    fullTitle: "SMART Cornell and CarbonWatch Kenya",
    kicker: "Kenya fieldwork · deployed prototype",
    summary:
      "Fieldwork in Kenya with Cornell SMART, and CarbonWatch Kenya: the public dashboard, SMS and USSD access, and survey the team built from it.",
    pages: [
      {
        heading: "The field",
        paragraphs: [
          "With Cornell's Student Multidisciplinary Applied Research Teams, under Dr. Fridah Mubichi-Kut. The team went to Laikipia and Nairobi to hear from farmers, conservancies and community members about the carbon market.",
          "Carbon credits can be real income, and as often a black box: who buys the credit, who gets paid, how the money moves.",
        ],
        photos: [
          { src: "/smart-1.jpg", alt: "SMART fieldwork in Kenya" },
          { src: "/smart-2.jpg", alt: "SMART fieldwork in Kenya" },
          { src: "/smart-3.jpg", alt: "SMART fieldwork in Kenya" },
        ],
      },
      {
        heading: "What the team built",
        paragraphs: [
          "CarbonWatch Kenya: a public data dashboard on Kenya's carbon projects, low-bandwidth SMS and USSD access to the same data, and SCOUT, an anonymous survey added after hearing how women were left out of carbon-market decisions.",
          "Six SMART students designed it. This was team work; the published article names Griffins as a project contributor.",
        ],
      },
      {
        heading: "On the record",
        paragraphs: [
          "Presented at the 25th annual SMART symposium on April 15, 2026. Cornell SC Johnson College of Business published the story a week later.",
          "From it: “The carbon market has been a politically charged issue in Kenya, so I was interested in the chance to become an ambassador of change in my country.”",
        ],
      },
      {
        heading: "Where it stands",
        paragraphs: [
          "The dashboard is public at carbonwatchkenya.com, built on Verra Registry data. Advisory partners named in the article: Kenya Wildlife Conservancies Association and AIID-Africa.",
          "At publication the team was on track for a soft launch that summer, once data stewards were in place. This page does not claim the launch happened.",
        ],
      },
    ],
    dates: "January – April 2026",
    place: "Laikipia and Nairobi, Kenya · Ithaca, NY",
    links: [
      { label: "Cornell article", href: ARTICLE_URL, external: true },
      { label: "carbonwatchkenya.com", href: "https://carbonwatchkenya.com/", external: true },
      { label: "Field note", href: "/field-notes/carbon-markets-kenya" },
      { label: "Repository", href: `${GITHUB}/carbon`, external: true },
    ],
    photos: [
      { src: "/smart-1.jpg", alt: "SMART fieldwork in Kenya" },
      { src: "/smart-2.jpg", alt: "SMART fieldwork in Kenya" },
      { src: "/smart-3.jpg", alt: "SMART fieldwork in Kenya" },
    ],
    placements: ["research-shelf", "crt", "route"],
    relatedIds: ["smart", "story-smart-fieldwork", "note-carbon-markets-kenya", "place-kenya"],
    route: "/research/smart-carbonwatch",
    origin: ["lib/room-content.ts research[1]", "lib/content.ts fieldNotes[0]", ARTICLE, "github.com/Griffins2005/carbon README"],
    check: "verified",
    sources: [ARTICLE, "github.com/Griffins2005/carbon README", "original Field Notes and Journey pages"],
    open: ["Whether the summer 2026 soft launch took place is not on record."],
  },

  // ───────────────────────────────────────────────────────────── field notes
  {
    id: "note-carbon-markets-kenya",
    kind: "note",
    title: "The murky business of clean air",
    kicker: "SMART · CarbonWatch Kenya",
    summary:
      "Cornell Business on CarbonWatch Kenya — the SMART dashboard and SMS/USSD system our team built after field interviews with Kenyan farmers and conservancies.",
    body: [
      "Carbon credits can be a real income stream for Kenyan farmers, and just as often a black box: who buys the credit, who gets paid, and how the money moves. After days on the road with Cornell SMART, our team built CarbonWatch Kenya — a public data dashboard plus low-bandwidth SMS and USSD access — so communities are not left out of their own market.",
      "I presented the work at the 25th annual SMART symposium. Cornell Business later published the story. The piece names me as a project contributor and quotes why the carbon market, politically charged at home, was a chance to be an ambassador of change — and why SMART is about extending a hand from a point of privilege.",
      "We also built SCOUT, an anonymous social survey inside the dashboard, after hearing how women were routinely left out of carbon-market conversations despite providing much of the labor. The full reporting, photographs, and team credits live in the Cornell SC Johnson story embedded below.",
    ],
    dates: "April 2026",
    dateISO: "2026-04-22",
    placements: ["reading-shelf", "research-shelf", "route"],
    relatedIds: ["smart-carbonwatch", "smart", "story-smart-fieldwork"],
    route: "/field-notes/carbon-markets-kenya",
    origin: ["lib/content.ts fieldNotes[0]"],
    check: "verified",
    sources: [ARTICLE],
    note: {
      slug: "carbon-markets-kenya",
      image: "/smart-1.jpg",
      source: {
        publication: "Cornell SC Johnson College of Business",
        label: "The murky business of clean air: Creating a transparent carbon market",
        url: ARTICLE_URL,
        date: "April 22, 2026",
        quote:
          "I’m a Kenyan citizen studying at Cornell as an international student. The carbon market has been a politically charged issue in Kenya, so I was interested in the chance to become an ambassador of change in my country.",
        iframe: true,
      },
      prototype: { label: "Prototype — carbonwatchkenya.com", url: "https://carbonwatchkenya.com/" },
    },
  },
  {
    id: "note-afrotech-2025",
    kind: "note",
    title: "Houston, URMC, and the Kenyan table",
    kicker: "AfroTech 2025 · URMC",
    summary:
      "Notes from the inaugural AfroTech trip with Underrepresented Minorities in Computing (URMC) — conversations with engineers, a week with Cornell friends, and Kenyans in the room.",
    body: [
      "AfroTech was the inaugural trip with Underrepresented Minorities in Computing (URMC): culture, innovation, and purpose in the same week. I spent it talking with engineers and professionals in careers I want, asking sharper questions, and practicing how I listen.",
      "The Kenyan community in Houston — familiar faces, shared laughter, and that unspoken pride of home — was its own chapter. Deep gratitude to URMC and its e-board for organizing the trip, and to Joanne Marime for gathering us. I left Houston motivated to build a career in tech that creates impact and opens doors for others.",
      "The original dispatch is the LinkedIn note linked below.",
    ],
    dates: "November 2025",
    dateISO: "2025-11-01",
    placements: ["reading-shelf", "route"],
    relatedIds: ["story-afrotech", "urmc"],
    route: "/field-notes/afrotech-2025",
    origin: ["lib/content.ts fieldNotes[1]"],
    check: "owner",
    sources: ["LinkedIn note, November 2025 (link not opened: LinkedIn requires sign-in)"],
    note: {
      slug: "afrotech-2025",
      image: "/afrotech-1.png",
      source: {
        publication: "LinkedIn",
        label: "AfroTech 2025 — career in tech, students in tech",
        url: "https://lnkd.in/p/gcgXs3_v",
        date: "November 2025",
        quote:
          "I left Houston with gratitude and motivation to pursue a career in tech that creates impact and opens doors for others.",
      },
    },
  },

  // ───────────────────────────────────────────────────────────── community stories (the television)
  {
    id: "story-afrotech",
    kind: "story",
    title: "AfroTech Conference 2025",
    summary:
      "At AfroTech with Cornell students from Underrepresented Minorities in Computing (URMC) and Kenyans at AfroTech",
    dates: "November 2025",
    place: "Houston, TX",
    photos: [
      { src: "/afrotech-1.png", alt: "AfroTech Conference 2025" },
      { src: "/afrotech-2.png", alt: "AfroTech Conference 2025" },
    ],
    links: [{ label: "Field note", href: "/field-notes/afrotech-2025" }],
    placements: ["tv", "route"],
    relatedIds: ["note-afrotech-2025", "urmc"],
    route: "/journey#story-afrotech",
    origin: ["lib/extracurriculars.ts activities[0]"],
    check: "owner",
    sources: ["original Journey page", "photographs in public/"],
  },
  {
    id: "story-blockchain-conf",
    kind: "story",
    title: "Cornell Blockchain Conference",
    summary: "Cornell Blockchain conference at Cornell Tech campus",
    dates: "April 2025",
    place: "Cornell Tech, Roosevelt Island, New York",
    photos: [
      { src: "/blockchain-conf-1.jpg", alt: "Cornell Blockchain Conference" },
      { src: "/blockchain-conf-2.jpg", alt: "Cornell Blockchain Conference" },
    ],
    placements: ["tv", "route"],
    relatedIds: ["cornell-blockchain"],
    route: "/journey#story-blockchain-conf",
    origin: ["lib/extracurriculars.ts activities[1]"],
    check: "owner",
    sources: ["original Journey page", "photographs in public/"],
    open: ["One line of text on record. A short first-person account would make this an episode and not a caption."],
  },
  {
    id: "story-smart-fieldwork",
    kind: "story",
    title: "SMART Program",
    summary:
      "Field visits and understanding the carbon market by talking to stakeholders and community members in Laikipia and Nairobi, Kenya with Student Multidisciplinary Applied Research Teams",
    dates: "January 2026",
    place: "Kenya",
    photos: [
      { src: "/smart-1.jpg", alt: "SMART Program" },
      { src: "/smart-2.jpg", alt: "SMART Program" },
      { src: "/smart-3.jpg", alt: "SMART Program" },
    ],
    links: [
      { label: "Field note", href: "/field-notes/carbon-markets-kenya" },
      { label: "Cornell article", href: ARTICLE_URL, external: true },
    ],
    placements: ["tv", "route"],
    relatedIds: ["smart-carbonwatch", "note-carbon-markets-kenya", "smart", "place-kenya"],
    route: "/journey#story-smart-fieldwork",
    origin: ["lib/extracurriculars.ts activities[2]"],
    check: "verified",
    sources: [ARTICLE, "git history: photographs and text first added 2026-02-04"],
    open: [
      "Date corrected from January 2025 to January 2026. The year follows the article (symposium April 2026, Griffins a sophomore) and the date the photographs were added. The month is the owner's own; confirm it.",
    ],
  },
  {
    id: "story-east",
    kind: "story",
    title: "East Africans Students Together (EAST)",
    summary: "Representing EAST at Black Life on the Hill (BLOTH) and AFCORNELL - field event organized by EAST",
    dates: "Treasurer · August 2025 – Present",
    place: "Cornell University",
    photos: [
      { src: "/east-1.jpg", alt: "East Africans Students Together (EAST)" },
      { src: "/east-2.jpg", alt: "East Africans Students Together (EAST)" },
    ],
    placements: ["tv", "route"],
    relatedIds: ["east-treasurer", "place-ithaca"],
    route: "/journey#story-east",
    origin: ["lib/extracurriculars.ts activities[3]"],
    check: "owner",
    sources: ["original Journey page", RESUME, "photographs in public/"],
  },
  {
    id: "story-redbud",
    kind: "story",
    title: "Red Bud Cooperative House",
    summary: "Mega camping trip with the Red Bud Cooperative house community",
    dates: "Fall 2024",
    place: "Robert Treman State Park, Ithaca",
    photos: [
      { src: "/redbud-1.jpg", alt: "Red Bud Cooperative House" },
      { src: "/redbud-2.jpg", alt: "Red Bud Cooperative House" },
    ],
    placements: ["tv", "route"],
    relatedIds: ["place-ithaca"],
    route: "/journey#story-redbud",
    origin: ["lib/extracurriculars.ts activities[4]"],
    check: "owner",
    sources: ["original Journey page", "photographs in public/"],
  },

  // ───────────────────────────────────────────────────────────── skills and coursework (the terminal)
  {
    id: "skills-languages",
    kind: "skill",
    title: "Languages",
    summary: "Programming languages, each with the work that used it.",
    placements: ["crt", "route"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.languages", "lib/content.ts toolkit.proven[0]", RESUME],
    check: "verified",
    sources: [RESUME, "project repositories"],
    open: ["Java is listed on the résumé; no project on this site uses it. It is shown without evidence, as a coursework language."],
    skills: {
      items: ["Python", "Java", "TypeScript", "JavaScript", "SQL", "Dart", "OCaml"],
      evidence: [
        { tech: "Python", ids: ["orca", "ltsct", "town-simulator", "mandategraph", "bank-marketing"] },
        { tech: "TypeScript", ids: ["noteleaf", "counterpoint", "go-no-go", "cf-ai-api-copilot"] },
        { tech: "JavaScript", ids: ["streamswap", "info1300-ta"] },
        { tech: "SQL", ids: ["nestopia", "noteleaf"] },
        { tech: "Dart", ids: ["craiive"] },
        { tech: "Java", ids: [] },
        { tech: "OCaml", ids: ["go-no-go"] },
      ],
    },
  },
  {
    id: "skills-ai-data",
    kind: "skill",
    title: "AI & Data",
    summary: "Libraries for agents, language models and data work.",
    placements: ["crt", "route"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.libraries", "lib/content.ts toolkit.proven[1]"],
    check: "verified",
    sources: ["project repositories", RESUME],
    skills: {
      items: ["LangGraph", "React Query", "HuggingFace Transformers", "Pandas"],
      evidence: [
        { tech: "LangGraph", ids: ["orca"] },
        { tech: "HuggingFace Transformers", ids: ["news-summarizer", "ai-debate"] },
        { tech: "Pandas", ids: ["bank-marketing"] },
        { tech: "React Query", ids: ["noteleaf"] },
      ],
    },
  },
  {
    id: "skills-backend-product",
    kind: "skill",
    title: "Backend & Product",
    summary: "Frameworks for services and interfaces.",
    placements: ["crt", "route"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.frameworks", "lib/content.ts toolkit.proven[2]", RESUME],
    check: "verified",
    sources: ["project repositories", RESUME],
    skills: {
      items: ["React", "Next.js", "Node.js", "FastAPI", "Fastify", "Django", "Flutter", "Tailwind CSS"],
      evidence: [
        { tech: "FastAPI", ids: ["nestopia", "orca"] },
        { tech: "Flutter", ids: ["craiive"] },
        { tech: "React", ids: ["nestopia", "streamswap", "orca"] },
        { tech: "Next.js", ids: ["noteleaf"] },
        { tech: "Fastify", ids: ["noteleaf"] },
        { tech: "Node.js", ids: ["noteleaf"] },
        { tech: "Django", ids: ["news-summarizer"] },
        { tech: "Tailwind CSS", ids: ["noteleaf"] },
      ],
    },
  },
  {
    id: "skills-infrastructure",
    kind: "skill",
    title: "Infrastructure",
    summary: "Tools for running and shipping software.",
    placements: ["crt", "route"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.tools", "lib/content.ts toolkit.proven[3]", RESUME],
    check: "verified",
    sources: ["project repositories", RESUME],
    open: ["Git, Linux, CI/CD and MongoDB are listed without a project on this site that shows them."],
    skills: {
      items: ["Git", "Docker", "Linux", "CI/CD", "PostgreSQL", "MongoDB", "Firebase", "Cloudflare Workers", "Durable Objects"],
      evidence: [
        { tech: "Docker", ids: ["noteleaf", "nestopia"] },
        { tech: "Cloudflare Workers", ids: ["cf-ai-api-copilot"] },
        { tech: "Durable Objects", ids: ["cf-ai-api-copilot"] },
        { tech: "PostgreSQL", ids: ["nestopia", "noteleaf"] },
        { tech: "Firebase", ids: ["craiive"] },
        { tech: "Git", ids: [] },
        { tech: "Linux", ids: [] },
        { tech: "CI/CD", ids: [] },
        { tech: "MongoDB", ids: [] },
      ],
    },
  },
  {
    id: "coursework-math",
    kind: "coursework",
    title: "Math & statistics",
    summary: "Cornell coursework in mathematics and statistics.",
    placements: ["crt", "route"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.coursework[0]"],
    check: "owner",
    sources: ["original Toolkit page", RESUME],
    courses: [
      "Calculus I",
      "Calculus II",
      "Linear Algebra for Data Science",
      "Applied Probability and Statistics",
      "Intro to Statistics",
    ],
  },
  {
    id: "coursework-computing",
    kind: "coursework",
    title: "Computing & NLP",
    summary: "Cornell coursework in computing, data science and language.",
    placements: ["crt", "route"],
    relatedIds: ["ai-debate"],
    route: "/toolkit",
    origin: ["lib/content.ts toolkit.coursework[1]", RESUME],
    check: "verified",
    sources: ["original Toolkit page", RESUME, "CS 1998 course report"],
    courses: [
      "Design & Web Programming",
      "Object-Oriented Programming and Data Structures",
      "Intro to Data Science",
      "Data Structures and Functional Programming",
      "Intro to Programming using Python",
      "Text Mining for History and Literature (NLP)",
      "Intro to AI Safety and Alignment",
    ],
  },

  // ───────────────────────────────────────────────────────────── places (the globe)
  {
    id: "place-kenya",
    kind: "place",
    title: "Kenya",
    summary: "Uasin Gishu, Mang'u High School, and SMART fieldwork in Laikipia and Nairobi.",
    placements: ["globe", "crt", "route"],
    relatedIds: ["smart-carbonwatch", "story-smart-fieldwork"],
    route: "/about#place-kenya",
    origin: ["lib/room-content.ts places[0]", "app/about/page.tsx", "lib/extracurriculars.ts activities[2]"],
    check: "owner",
    sources: ["original About and Journey pages", ARTICLE, "the owner's vision document (Uasin Gishu as home)"],
    open: [
      "Mang'u High School is named on the original site with no dates and no story. Leadership or other stories from those years are not written; they need the owner's own words.",
      "Uasin Gishu as home comes from the owner's vision document, not from the published site or the résumé. The story names the county only; the pin and the arrival's target are not a home address. Confirm the county should be named in public.",
    ],
    geo: {
      lat: 0.6,
      lon: 35.03,
      chapters: [
        {
          title: "Uasin Gishu",
          paragraphs: [
            "Home ground. Rural Uasin Gishu is the place named on the globe, and the farmland outside the window is an artistic view of that highland country — not a photograph of a house, and not a pin on a street.",
            "The path on the record runs from there through Mang'u High School to Cornell. The window keeps the landscape; it does not pretend to be a family address.",
          ],
        },
        {
          title: "Mang'u High School",
          paragraphs: [
            "Secondary school, and where the path to Cornell starts on the record. No stories from those years are written here yet.",
          ],
        },
        {
          title: "Laikipia and Nairobi",
          paragraphs: [
            "SMART fieldwork, January 2026: field visits and conversations with stakeholders and community members about the carbon market. CarbonWatch Kenya came out of it.",
          ],
          relatedIds: ["smart-carbonwatch", "story-smart-fieldwork"],
        },
      ],
    },
  },
  {
    id: "place-ithaca",
    kind: "place",
    title: "Ithaca, New York",
    summary: "Cornell: the degree, the teaching, the lab, and the communities on campus.",
    placements: ["globe", "crt", "route"],
    relatedIds: ["ai-innovation-lab", "info1300-ta", "story-east", "story-redbud"],
    route: "/about#place-ithaca",
    origin: ["lib/room-content.ts places[1]", "app/about/page.tsx"],
    check: "owner",
    sources: [RESUME, "original About page", `${OWNER_DEC_1}: the minor is intended, not yet declared`],
    geo: {
      lat: 42.44,
      lon: -76.5,
      chapters: [
        {
          title: "Cornell",
          paragraphs: [
            `${identity.name} studies ${identity.education.degree} at Cornell University, class of ${identity.gradYear}, with a concentration in ${identity.education.concentration} and ${minorPhrase}.`,
            "Ithaca is where the studying and the Cornell work sit: teaching intro web development, applied AI with the Bowers CIS lab, SMART research, and the software built alongside school.",
          ],
          relatedIds: ["ai-innovation-lab", "info1300-ta"],
        },
        {
          title: "On campus",
          paragraphs: [
            "East Africans Students Together, as treasurer since August 2025. Red Bud Cooperative House, and its camping trip to Robert Treman State Park in fall 2024. The photographs are on the television.",
          ],
          relatedIds: ["story-east", "story-redbud"],
        },
      ],
    },
  },
  {
    id: "place-bengaluru",
    kind: "place",
    title: "Bengaluru, India",
    summary: "The LTSCT internship, summer 2026.",
    placements: ["globe", "crt", "route"],
    relatedIds: ["ltsct"],
    route: "/about#place-bengaluru",
    origin: ["lib/room-content.ts places[2]", "lib/content.ts roles[1]"],
    check: "verified",
    sources: [RESUME],
    geo: {
      lat: 12.97,
      lon: 77.59,
      chapters: [
        {
          title: "LTSCT",
          paragraphs: [
            "Software Engineering Intern at Larsen & Toubro Semiconductor Technologies, June 2026 – August 2026. Plugin-based Python test automation for 500+ official NIST vectors at 100% conformance, plus an AI agent layer that triaged every failure across the pipeline.",
            "The light is the city of that internship. It is not a home, and not a street address.",
          ],
          relatedIds: ["ltsct"],
        },
      ],
    },
  },

  // ───────────────────────────────────────────────────────────── reading shelf
  {
    id: "reading-journal",
    kind: "reading",
    title: "Reading Journal",
    kicker: "Not filled in",
    summary: "The shelf for books actually read. Empty on purpose until a real note exists.",
    body: [
      "This volume is the shelf for books actually read and what they changed. No titles are invented to make the row look finished.",
      "When a real note exists, it replaces this page. Until then the slot stays empty on purpose.",
    ],
    placements: ["reading-shelf"],
    origin: ["lib/room-content.ts reading[0]"],
    check: "owner",
    sources: ["room only"],
    open: ["No reading notes exist in any source. The volume stays blank until the owner writes one."],
  },
  {
    id: "poetry-quotes",
    kind: "reading",
    title: "Poetry & Quotes",
    kicker: "Not filled in",
    summary: "Poems and quotations, only when they are Griffins' own or properly attributed.",
    body: [
      "Poems and quotations go here only when they are Griffins' own or properly attributed. Nothing is drafted to stand in for a page that has not been written.",
    ],
    placements: ["reading-shelf"],
    origin: ["lib/room-content.ts reading[1]"],
    check: "owner",
    sources: ["room only"],
    open: ["No poems or quotations exist in any source."],
  },
  {
    id: "field-notes",
    kind: "reading",
    title: "Field Notes",
    kicker: "Dispatches",
    summary: "The two dispatches: carbon markets in Kenya, and AfroTech 2025.",
    placements: ["reading-shelf", "route"],
    relatedIds: ["note-carbon-markets-kenya", "note-afrotech-2025"],
    route: "/field-notes",
    origin: ["app/field-notes/page.tsx", "lib/room-content.ts reading[2]"],
    check: "verified",
    sources: ["the two field-note records"],
  },

  // ───────────────────────────────────────────────────────────── live activity
  {
    id: "github-activity",
    kind: "activity",
    title: "GitHub activity",
    kicker: "Live Desk",
    summary:
      "Recent GitHub activity, read live. Work in a private repository is counted but never named: no repository, branch, message or link.",
    placements: ["crt", "route"],
    relatedIds: ["now"],
    route: "/live-desk",
    origin: ["app/live-desk/page.tsx", "app/api/live-desk/route.ts"],
    check: "verified",
    sources: ["GitHub events API, through /api/live-desk"],
  },

  // ───────────────────────────────────────────────────────────── directory (the telephone)
  {
    id: "link-github",
    kind: "link",
    title: "GitHub",
    summary: "Public repositories.",
    links: [{ label: "GitHub", href: identity.social.github, external: true }],
    placements: ["phone", "crt", "route"],
    route: "/about#contact",
    origin: ["lib/site.ts socialUrls", "app/components/Footer.tsx"],
    check: "verified",
    sources: ["link opens"],
  },
  {
    id: "link-linkedin",
    kind: "link",
    title: "LinkedIn",
    summary: "Professional profile.",
    links: [{ label: "LinkedIn", href: identity.social.linkedin, external: true }],
    placements: ["phone", "crt", "route"],
    route: "/about#contact",
    origin: ["lib/site.ts socialUrls", "app/components/Footer.tsx"],
    check: "owner",
    sources: ["original site"],
  },
  {
    id: "link-email",
    kind: "link",
    title: "Email",
    summary: "Cornell address.",
    links: [{ label: "Email", href: `mailto:${identity.email}` }],
    placements: ["phone", "crt", "route"],
    route: "/about#contact",
    origin: ["lib/site.ts email", "app/components/Footer.tsx"],
    check: "verified",
    sources: [RESUME],
  },
  {
    id: "link-gmail",
    kind: "link",
    title: "Gmail",
    summary: "Personal address.",
    links: [{ label: "Gmail", href: `mailto:${identity.personalEmail}` }],
    placements: ["phone", "crt", "route"],
    route: "/about#contact",
    origin: ["lib/room-content.ts directories"],
    check: "owner",
    sources: ["room only"],
  },
  {
    id: "link-x",
    kind: "link",
    title: "X",
    summary: "X profile.",
    links: [{ label: "X", href: identity.social.twitter, external: true }],
    placements: ["phone", "crt", "route"],
    route: "/about#contact",
    origin: ["lib/site.ts socialUrls", "app/components/Footer.tsx"],
    check: "owner",
    sources: ["original site"],
  },
  {
    id: "resume",
    kind: "link",
    title: "Résumé",
    summary: "One page, PDF, updated October 2026.",
    links: [{ label: "Résumé", href: "/resume.pdf", external: true }],
    placements: ["phone", "crt", "route"],
    route: "/resume.pdf",
    origin: ["public/resume.pdf", "app/components/Navigation.tsx"],
    check: "verified",
    sources: [RESUME],
  },
  {
    id: "link-site",
    kind: "link",
    title: "This site",
    summary: "The public address of this portfolio.",
    links: [{ label: "This site", href: identity.site, external: true }],
    placements: ["phone", "route"],
    route: "/about#contact",
    origin: ["lib/room-content.ts directories"],
    check: "owner",
    sources: ["room only"],
  },
  {
    id: "link-text-edition",
    kind: "link",
    title: "Text edition",
    summary: "Everything in this room as plain pages: no 3D, no motion.",
    links: [{ label: "Text edition", href: "/about" }],
    placements: ["phone", "crt", "route"],
    route: "/about",
    origin: ["new: the original pages, kept as the accessible way in"],
    check: "verified",
    sources: ["routes build and open"],
  },
];

const index = new Map(records.map((item) => [item.id, item]));
if (index.size !== records.length) throw new Error("registry: two records share an id");
for (const item of records) {
  for (const id of item.relatedIds ?? []) if (!index.has(id)) throw new Error(`registry: ${item.id} relates to missing ${id}`);
  for (const proof of item.skills?.evidence ?? []) {
    for (const id of proof.ids) if (!index.has(id)) throw new Error(`registry: ${item.id} cites missing ${id}`);
  }
  for (const chapter of item.geo?.chapters ?? []) {
    for (const id of chapter.relatedIds ?? []) if (!index.has(id)) throw new Error(`registry: ${item.id} chapter relates to missing ${id}`);
  }
}

export function get(id: string): ContentRecord {
  const found = index.get(id);
  if (!found) throw new Error(`registry: no record ${id}`);
  return found;
}

export function find(id: string): ContentRecord | undefined {
  return index.get(id);
}

export function ofKind(kind: Kind): ContentRecord[] {
  return records.filter((item) => item.kind === kind);
}

export function placedIn(placement: Placement): ContentRecord[] {
  return records.filter((item) => item.placements.includes(placement));
}

/** The fixed orders the room is built around. The furniture has exactly these slots; none are added. */
export const order = {
  library: ["orca", "noteleaf", "nestopia", "town-simulator", "streamswap"],
  researchShelf: ["ai-debate", "smart-carbonwatch"],
  readingShelf: ["reading-journal", "poetry-quotes", "field-notes"],
  journals: ["ltsct", "craiive", "ai-innovation-lab", "info1300-ta", "cornell-blockchain"],
  experience: ["ai-innovation-lab", "ltsct", "craiive", "info1300-ta", "smart", "amrc"],
  work: ["orca", "noteleaf", "nestopia", "town-simulator", "streamswap", "mandategraph", "counterpoint", "go-no-go", "cf-ai-api-copilot", "news-summarizer", "bank-marketing"],
  community: ["story-afrotech", "story-blockchain-conf", "story-smart-fieldwork", "story-east", "story-redbud"],
  places: ["place-kenya", "place-ithaca", "place-bengaluru"],
  directory: ["link-github", "link-linkedin", "link-email", "link-gmail", "link-x", "resume", "link-site", "link-text-edition"],
  memberships: ["colorstack", "codepath", "rotaract", "fgsu", "nsbe", "urmc", "cornell-blockchain"],
  programs: ["ai4all", "codepath", "capital-one"],
} as const;

for (const [name, ids] of Object.entries(order)) {
  for (const id of ids) if (!index.has(id)) throw new Error(`registry: order.${name} names missing ${id}`);
}

/** Every paragraph of a record, in reading order: the body, or the pages one after another. */
export function fullText(item: ContentRecord): string[] {
  if (item.pages) return item.pages.flatMap((page) => page.paragraphs);
  return item.body ?? [item.summary];
}
