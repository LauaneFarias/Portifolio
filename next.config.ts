import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  images: { formats: ["image/avif", "image/webp"] },
  // If you keep projects in an iCloud-synced folder (e.g. ~/Desktop), iCloud
  // can evict the build dir mid-run and 500 the dev server. A `.nosync` name
  // is never synced. Remove this line if your project isn't in iCloud.
  distDir: ".next.nosync",
  // Hide the floating "N" dev badge (errors still open the overlay). Dev-only; never shown in production.
  devIndicators: false,
};

export default nextConfig;
