import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: false,
  // If you keep projects in an iCloud-synced folder (e.g. ~/Desktop), iCloud
  // can evict the build dir mid-run and 500 the dev server. A `.nosync` name
  // is never synced. Remove this line if your project isn't in iCloud.
  distDir: ".next.nosync",
};

export default nextConfig;
