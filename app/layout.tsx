import type { Metadata, Viewport } from "next";
import { Caveat, Oswald, Playfair_Display, Source_Serif_4, Libre_Franklin } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import SiteChrome from "./components/SiteChrome";
import PersonJsonLd from "./components/PersonJsonLd";
import {
  defaultDescription,
  defaultTitle,
  getSiteUrl,
  siteKeywords,
  siteName,
  twitterHandle,
} from "@/lib/site";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  variable: "--font-oswald",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

const franklin = Libre_Franklin({
  subsets: ["latin"],
  variable: "--font-franklin",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

const site = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: defaultTitle,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
  applicationName: `${siteName} Portfolio`,
  keywords: [...siteKeywords],
  authors: [{ name: siteName, url: site }],
  creator: siteName,
  publisher: siteName,
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: `${siteName} — Portfolio`,
    title: defaultTitle,
    description: defaultDescription,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: defaultTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    creator: twitterHandle,
    site: twitterHandle,
    images: ["/opengraph-image"],
  },
  other: {
    "profile:first_name": "Griffins",
    "profile:last_name": "Lelgut",
    "geo.region": "US-NY",
    "geo.placename": "Ithaca",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4ead8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // Lets Next.js switch smooth scrolling off while it jumps to the top of a new page.
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${oswald.variable} ${sourceSerif.variable} ${franklin.variable} ${caveat.variable}`}
      // Browser extensions (e.g. Zapply) inject attributes like data-zapply-theme before hydrate.
      suppressHydrationWarning
    >
      <body className="min-h-screen text-[var(--color-ink)]">
        <PersonJsonLd />
        <SiteChrome>{children}</SiteChrome>
        <SpeedInsights />
      </body>
    </html>
  );
}
