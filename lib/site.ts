import { identity } from "./registry";

/**
 * Canonical site URL for metadata, sitemap, and JSON-LD.
 * Set NEXT_PUBLIC_SITE_URL in Vercel (e.g. https://yourdomain.com).
 */
export function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

// Identity and education are written once, in the content registry.
export const siteName = identity.name;
export const siteShortName = identity.name;
export const legalName = identity.legalName;
export const gradYear = identity.gradYear;
export const location = identity.location;
export const email = identity.email;
export const twitterHandle = "@K_Griffins8";

export const education = {
  ...identity.education,
  classYear: `'${gradYear.slice(-2)}`,
} as const;

export const socialUrls = identity.social;

export const defaultTitle = `${siteName} | Cornell Software & Applied AI Engineer`;

export const tagline = "Software Engineering · AI Agents · Full-Stack";

export const defaultDescription =
  "Griffins K. Lelgut is a Cornell Bowers CIS Information Science student (’28) from Mang’u High School, Kenya. Applied AI at Cornell, SWE intern at LTSCT and CRAIIVE, building ORCA, Noteleaf, Nestopia, and CarbonWatch Kenya. Seeking Summer 2027 SWE and ML internships.";

export const siteKeywords = [
  "Griffins K. Lelgut",
  "Griffins Kiptanui Lelgut Too",
  "Griffins Lelgut",
  "Griffins Lelgut Too",
  "Cornell software engineer",
  "Cornell Information Science",
  "Cornell Bowers CIS",
  "software engineering intern",
  "machine learning intern",
  "applied AI engineer",
  "LTSCT intern",
  "Larsen & Toubro Semiconductor Technologies",
  "CRAIIVE",
  "CarbonWatch Kenya",
  "Mang'u High School",
  "AI agents",
  "LangGraph",
  "full-stack developer",
  "Ithaca NY",
  "Kenya Cornell",
] as const;
