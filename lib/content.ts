export const availability = "Summer 2027 · Co-op SP 27 / FA 27";
export const availabilityFocus = "SWE / ML internships";

export const navItems = [
  { href: "/work", label: "Work" },
  { href: "/experience", label: "Experience" },
  { href: "/live-desk", label: "Live Desk" },
  { href: "/journey", label: "Journey" },
  { href: "/toolkit", label: "Toolkit" },
  { href: "/field-notes", label: "Field Notes" },
  { href: "/about", label: "About" },
] as const;

export const stats = [
  { value: "2", label: "SWE internships — LTSCT and CRAIIVE" },
  { value: "1", label: "Teaching Assistant — Cornell Bowers CIS, Intro to Web Development" },
  { value: "1", label: "Research Assistant & Webmaster — SMART Cornell, under Dr. Fridah Mubichi-Kut" },
  { value: "1,200+", label: "GitHub contributions" },
] as const;

export const roles = [
  {
    title: "Applied AI Engineer",
    org: "AI Innovation Lab, Cornell Bowers CIS",
    dates: "August 2026 – Present",
    place: "Ithaca, NY",
    logo: "/logos/cornell-bowers.png",
    summary:
      "Building and deploying applied AI systems with the Bowers CIS AI Innovation Lab — agentic workflows, evaluation, and production-minded infrastructure for Cornell stakeholders.",
  },
  {
    title: "Software Engineering Intern",
    org: "Larsen & Toubro Semiconductor Technologies",
    dates: "June 2026 – August 2026",
    place: "Bengaluru, India",
    logo: "/logos/ltsct.png",
    summary:
      "Plugin-based Python test automation for 500+ official NIST vectors at 100% conformance, plus an AI agent layer that triaged every failure across the pipeline.",
  },
  {
    title: "Software Engineering Intern, Full-Stack",
    org: "CRAIIVE",
    dates: "September 2025 – May 2026",
    place: "Ithaca, NY",
    logo: "/logos/craiiive.png",
    logoMark: true,
    summary:
      "Gemini-powered recipe pipeline across three production Flutter screens, with Firebase schema and indexing work that cut latency in live inventory workflows.",
  },
  {
    title: "Teaching Assistant",
    org: "Cornell Bowers CIS — Intro to Web Development",
    dates: "August 2025 – December 2025",
    place: "Ithaca, NY",
    logo: "/logos/cornell-bowers.png",
    summary:
      "Led weekly labs for 40+ students on HTML, CSS, and JavaScript. Co-designed rubrics and evaluation scripts that cut assignment turnaround by 30%.",
  },
  {
    title: "Research Assistant & Webmaster",
    org: "SMART Cornell — under Dr. Fridah Mubichi-Kut",
    dates: "2025",
    place: "Ithaca, NY / Kenya",
    logo: "/logos/cornell-johnson.png",
    summary:
      "Webmaster and research support for Student Multidisciplinary Applied Research Teams, including digital infrastructure for the carbon-markets field program in Kenya.",
  },
  {
    title: "Project Coordinator",
    org: "Accessible Media Resource Center, Cornell SDS",
    dates: "May 2025 – Present",
    place: "Ithaca, NY",
    logo: "/logos/cornell-seal.png",
    logoSeal: true,
    summary:
      "Managed workflows, scheduling, and quality-control proofreading so students received accessible course formats on time.",
  },
] as const;

export const programs = [
  { name: "AI4ALL", detail: "AI Ignite Fellow & Accelerator" },
  { name: "CodePath", detail: "Technical Interview Prep 101" },
  { name: "Capital One", detail: "Analyst Early Internship Program Summit" },
] as const;

export const leadership = [
  {
    title: "Treasurer",
    org: "Cornell East Africans Together",
    detail: "Club budget, funding requests, and event finances.",
  },
] as const;

export const memberships = [
  "ColorStack",
  "CodePath",
  "Cornell Rotaract",
  "First Generation Student Union",
  "NSBE",
  "Underrepresented Minorities in Computing (URMC)",
  "Cornell Blockchain",
] as const;

export type WorkItem = {
  slug: string;
  title: string;
  kicker: string;
  year: string;
  category: "agents" | "fullstack" | "data";
  blurb: string;
  outcome?: string;
  stack: string[];
  href?: string;
  repo?: string;
  image?: string;
};

export const work: WorkItem[] = [
  {
    slug: "orca",
    title: "ORCA",
    kicker: "Agent Systems",
    year: "2026",
    category: "agents",
    blurb:
      "Deterministic policy gate and independent judge agent for AI-agent safety. Screens every action before execution.",
    outcome:
      "Blocks unsafe actions via denylist and human approval. Task–judge disagreement freezes the run.",
    stack: ["Python", "FastAPI", "LangGraph", "React"],
  },
  {
    slug: "noteleaf",
    title: "Noteleaf",
    kicker: "AI Productivity",
    year: "2026",
    category: "fullstack",
    blurb:
      "Privacy-minded ambient meeting notetaker. On-device transcription, sub-second classification, NVIDIA Nemotron recaps.",
    stack: ["Next.js", "Fastify", "TypeScript", "PostgreSQL", "Prisma", "Docker"],
    repo: "https://github.com/Griffins2005/noteleaf",
  },
  {
    slug: "nestopia",
    title: "Nestopia",
    kicker: "Full-Stack",
    year: "2025",
    category: "fullstack",
    blurb:
      "Rental marketplace with preference-weighted compatibility scores, listings, auth, and landlord–renter workflows.",
    stack: ["React", "FastAPI", "PostgreSQL", "Leaflet"],
    href: "https://nestopia-rental.vercel.app",
    repo: "https://github.com/Griffins2005/Nestopia",
    image: "/redbud-1.jpg",
  },
  {
    slug: "cf-ai-api-copilot",
    title: "CF AI API Copilot",
    kicker: "Edge AI",
    year: "2025",
    category: "agents",
    blurb:
      "Cloudflare-native assistant that ingests OpenAPI specs, persists digests in Durable Objects, and answers multi-turn API questions.",
    stack: ["Cloudflare Workers", "Workers AI", "Durable Objects"],
    repo: "https://github.com/Griffins2005/cf-ai-api-copilot",
  },
  {
    slug: "news-summarizer",
    title: "AI News Summarizer",
    kicker: "NLP",
    year: "2025",
    category: "data",
    blurb:
      "Transformer summaries of long-form articles with fake-news classification in a Django interface.",
    stack: ["Django", "HuggingFace", "T5/BART"],
    repo: "https://github.com/Griffins2005/News-Summarizer",
  },
  {
    slug: "bank-marketing",
    title: "Bank Marketing Analytics",
    kicker: "Data & ML",
    year: "2025",
    category: "data",
    blurb:
      "EDA, feature engineering, and models on 40,000+ banking customers to predict campaign subscription.",
    stack: ["Python", "Pandas", "scikit-learn"],
    repo: "https://github.com/Griffins2005/-Bank-Marketing-Campaign",
  },
];

export const toolkit = {
  languages: ["Python", "Java", "TypeScript", "JavaScript", "SQL", "Dart"],
  frameworks: ["React", "Next.js", "Node.js", "FastAPI", "Django", "Flutter", "Tailwind CSS"],
  tools: ["Git", "Docker", "Linux", "CI/CD", "PostgreSQL", "MongoDB", "Firebase", "Cloudflare Workers"],
  libraries: ["LangGraph", "React Query", "HuggingFace Transformers", "Pandas"],
  proven: [
    { area: "Languages", used: "Python → ORCA and NIST validation · TypeScript → Noteleaf" },
    { area: "AI & Data", used: "LangGraph → ORCA · HuggingFace → News Summarizer" },
    { area: "Backend & Product", used: "FastAPI / Postgres → Nestopia · Flutter / Firebase → CRAIIVE" },
    { area: "Infrastructure", used: "Docker → Noteleaf · Workers / Durable Objects → CF AI API Copilot" },
  ],
  coursework: [
    {
      group: "Math & statistics",
      items: [
        "Calculus I",
        "Calculus II",
        "Linear Algebra for Data Science",
        "Applied Probability and Statistics",
        "Intro to Statistics",
      ],
    },
    {
      group: "Computing & NLP",
      items: [
        "Design & Web Programming",
        "Object-Oriented Programming and Data Structures",
        "Intro to Data Science",
        "Data Structures and Functional Programming",
        "Intro to Programming using Python",
        "Text Mining for History and Literature (NLP)",
      ],
    },
  ],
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
};

export const fieldNotes: FieldNote[] = [
  {
    slug: "carbon-markets-kenya",
    kicker: "SMART · CarbonWatch Kenya",
    title: "The murky business of clean air",
    date: "April 2026",
    dateISO: "2026-04-22",
    dek: "Cornell Business on CarbonWatch Kenya — the SMART dashboard and SMS/USSD system our team built after field interviews with Kenyan farmers and conservancies.",
    image: "/smart-1.jpg",
    body: [
      "Carbon credits can be a real income stream for Kenyan farmers, and just as often a black box: who buys the credit, who gets paid, and how the money moves. After days on the road with Cornell SMART, our team built CarbonWatch Kenya — a public data dashboard plus low-bandwidth SMS and USSD access — so communities are not left out of their own market.",
      "I presented the work at the 25th annual SMART symposium. Cornell Business later published the story. The piece names me as a project contributor and quotes why the carbon market, politically charged at home, was a chance to be an ambassador of change — and why SMART is about extending a hand from a point of privilege.",
      "We also built SCOUT, an anonymous social survey inside the dashboard, after hearing how women were routinely left out of carbon-market conversations despite providing much of the labor. The full reporting, photographs, and team credits live in the Cornell SC Johnson story embedded below.",
    ],
    source: {
      publication: "Cornell SC Johnson College of Business",
      label: "The murky business of clean air: Creating a transparent carbon market",
      url: "https://business.cornell.edu/news/2026/04/22/the-murky-business-of-clean-air/",
      date: "April 22, 2026",
      quote:
        "I’m a Kenyan citizen studying at Cornell as an international student. The carbon market has been a politically charged issue in Kenya, so I was interested in the chance to become an ambassador of change in my country.",
      iframe: true,
    },
    prototype: {
      label: "Prototype — carbonwatchkenya.com",
      url: "https://carbonwatchkenya.com/",
    },
  },
  {
    slug: "afrotech-2025",
    kicker: "AfroTech 2025 · URMC",
    title: "Houston, URMC, and the Kenyan table",
    date: "November 2025",
    dateISO: "2025-11-01",
    dek: "Notes from the inaugural AfroTech trip with Underrepresented Minorities in Computing (URMC) — conversations with engineers, a week with Cornell friends, and Kenyans in the room.",
    image: "/afrotech-1.png",
    body: [
      "AfroTech was the inaugural trip with Underrepresented Minorities in Computing (URMC): culture, innovation, and purpose in the same week. I spent it talking with engineers and professionals in careers I want, asking sharper questions, and practicing how I listen.",
      "The Kenyan community in Houston — familiar faces, shared laughter, and that unspoken pride of home — was its own chapter. Deep gratitude to URMC and its e-board for organizing the trip, and to Joanne Marime for gathering us. I left Houston motivated to build a career in tech that creates impact and opens doors for others.",
      "The original dispatch is the LinkedIn note linked below.",
    ],
    source: {
      publication: "LinkedIn",
      label: "AfroTech 2025 — career in tech, students in tech",
      url: "https://lnkd.in/p/gcgXs3_v",
      date: "November 2025",
      quote:
        "I left Houston with gratitude and motivation to pursue a career in tech that creates impact and opens doors for others.",
    },
  },
];
