import {
  defaultDescription,
  education,
  email,
  getSiteUrl,
  location,
  siteName,
  legalName,
  socialUrls,

} from "@/lib/site";

const knowsAbout = [
  "Software Engineering",
  "Full-Stack Development",
  "AI Agents",
  "Information Science",
  "Python",
  "React",
  "Next.js",
  "LangGraph",
  "Flutter",
  "Firebase",
  "FastAPI",
] as const;

export default function PersonJsonLd() {
  const base = getSiteUrl();
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${base}/#person`,
    name: siteName,
    givenName: "Griffins",
    additionalName: "K.",
    familyName: "Lelgut",
    alternateName: [legalName, "Griffins Lelgut", "Griffins Lelgut Too"],
    url: base,
    image: {
      "@type": "ImageObject",
      url: `${base}/headshot.jpeg`,
      caption: siteName,
    },
    jobTitle: "Applied AI Engineer",
    description: defaultDescription,
    email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ithaca",
      addressRegion: "NY",
      addressCountry: "US",
    },
    nationality: {
      "@type": "Country",
      name: "Kenya",
    },
    knowsLanguage: ["en", "sw"],
    alumniOf: {
      "@type": "EducationalOrganization",
      name: "Mang'u High School",
      address: {
        "@type": "PostalAddress",
        addressCountry: "KE",
      },
    },
    worksFor: {
      "@type": "CollegeOrUniversity",
      name: "Cornell Bowers CIS",
      url: "https://cis.cornell.edu",
    },
    memberOf: {
      "@type": "CollegeOrUniversity",
      name: education.university,
      url: "https://www.cornell.edu",
    },
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: education.university,
      url: "https://www.cornell.edu",
    },
    hasOccupation: {
      "@type": "Occupation",
      name: "Student",
      occupationLocation: {
        "@type": "City",
        name: location,
      },
      skills: knowsAbout.join(", "),
    },
    knowsAbout: [...knowsAbout],
    sameAs: [socialUrls.github, socialUrls.linkedin, socialUrls.twitter],
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    name: `${siteName} — Portfolio`,
    url: base,
    description: defaultDescription,
    inLanguage: "en-US",
    about: {
      "@type": "Person",
      "@id": `${base}/#person`,
    },
    author: {
      "@type": "Person",
      "@id": `${base}/#person`,
    },
    publisher: {
      "@type": "Person",
      "@id": `${base}/#person`,
    },
  };

  const profilePage = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${base}/#profilepage`,
    url: base,
    name: `${siteName} — Portfolio`,
    description: defaultDescription,
    dateModified: new Date().toISOString().split("T")[0],
    mainEntity: {
      "@type": "Person",
      "@id": `${base}/#person`,
    },
    isPartOf: {
      "@type": "WebSite",
      "@id": `${base}/#website`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePage) }}
      />
    </>
  );
}
