import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  images: { formats: ["image/avif", "image/webp"] },
  // If you keep projects in an iCloud-synced folder (e.g. ~/Desktop), iCloud
  // can evict the build dir mid-run and 500 the dev server. A `.nosync` name
  // is never synced. Remove this line if your project isn't in iCloud.
  distDir: process.env.NETLIFY === "true" ? ".next" : ".next.nosync",
  // Hide the floating "N" dev badge (errors still open the overlay). Dev-only; never shown in production.
  devIndicators: false,
  // The dev server kept climbing to ~6 GB and pinning every core while idle, then restarting itself.
  // Turbopack's on-disk dev cache was the likely culprit, so it is turned off here.
  experimental: { turbopackFileSystemCacheForDev: false },
};

export default nextConfig;
