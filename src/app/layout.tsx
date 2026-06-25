import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next Creative Starter",
  description: "Next.js + Tailwind + GSAP / OGL / Three / Lenis",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
