import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/extracurriculars", destination: "/journey", permanent: true },
      { source: "/orgs", destination: "/about", permanent: true },
    ];
  },
};

export default nextConfig;
