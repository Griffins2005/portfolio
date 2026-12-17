"use client";

import { usePathname } from "next/navigation";
import Footer from "./Footer";
import Navigation from "./Navigation";

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return children;
  return (
    <>
      <Navigation />
      <main>{children}</main>
      <Footer />
    </>
  );
}
