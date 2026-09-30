import type { NextConfig } from "next";

/**
 * NEXT_PUBLIC_API_URL is baked into the static export at build time, so a production build
 * (`next build`, NODE_ENV=production) must be told where the API lives. Only `next dev` is
 * allowed to fall back to the local `wrangler dev` address.
 */
const LOCAL_API_URL = "http://localhost:8787";
const configured = process.env.NEXT_PUBLIC_API_URL?.trim();

if (!configured && process.env.NODE_ENV === "production") {
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. A production build would point the site at " +
    `${LOCAL_API_URL}. Set it to the deployed API origin, e.g. ` +
    "NEXT_PUBLIC_API_URL=https://api.thegrowingdisciples.com npx next build",
  );
}
if (!configured) {
  console.warn(`[next.config] NEXT_PUBLIC_API_URL not set; using ${LOCAL_API_URL} (dev only)`);
}

const nextConfig: NextConfig = {
  output: "export",
  env: {
    NEXT_PUBLIC_API_URL: configured || LOCAL_API_URL,
  },
};

export default nextConfig;
