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

export const siteName = "Griffins K. Lelgut";
export const siteShortName = "Griffins K. Lelgut";
export const legalName = "Griffins Kiptanui Lelgut Too";
export const gradYear = "2028";
export const location = "Ithaca, NY";
export const email = "gkl39@cornell.edu";
export const twitterHandle = "@K_Griffins8";

export const education = {
  degree: "Information Science",
  concentration: "Data Science",
  minor: "Interactive Technology and AI",
  university: "Cornell University",
  classYear: `'${gradYear.slice(-2)}`,
} as const;

export const socialUrls = {
  github: "https://github.com/Griffins2005",
  linkedin: "https://www.linkedin.com/in/griffins-kiptanui-374a1a277",
  twitter: "https://x.com/K_Griffins8",
} as const;

export const defaultTitle = `${siteName} | Building Intelligent Systems`;

export const tagline = "Software Engineering · AI Agents · Full-Stack";

export const defaultDescription =
  "Magazine portfolio of Griffins K. Lelgut — Cornell Information Science student (’28) building accountable AI products, validation infrastructure, and human-centered software.";

export const siteKeywords = [
  "Griffins K. Lelgut",
  "Griffins Kiptanui Lelgut Too",
  "Griffins Lelgut",
  "Cornell University",
  "Cornell Information Science",
  "Data Science",
  "Interactive Technology and AI",
  "Machine Learning",
  "AI Agents",
  "Full-Stack Developer",
  "Software Engineer",
  "LangGraph",
  "Python",
  "React",
  "Next.js",
  "Flutter",
  "Firebase",
  "FastAPI",
  "Kenya",
  "Ithaca",
  "Portfolio",
] as const;
