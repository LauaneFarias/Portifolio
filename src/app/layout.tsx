import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import { Loader } from "@/components/Intro";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { QueuedScrollReveal } from "@/components/QueuedScrollReveal";
import { ProjectTransition } from "@/components/ProjectTransition";
import "./globals.css";

const thunder = localFont({ src: "../fonts/Thunder-VF.ttf", weight: "100 900", variable: "--font-thunder", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const wide = localFont({ src: "../fonts/42dotSans-latin.woff2", weight: "300 800", variable: "--font-42dot", display: "swap" });

export const metadata: Metadata = {
  title: "Oddcelo — Motion Designer",
  description: "Digital art, films & advertising. Motion design, 3D and AI motion graphics, based in Dubai.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${thunder.variable} ${inter.variable} ${wide.variable}`}>
      <body className="font-sans">
        <SmoothScroll />
        <QueuedScrollReveal />
        <Loader />
        <ProjectTransition>
        <Nav />
        <div data-page className="page-shell">
          {children}
        </div>
        </ProjectTransition>
      </body>
    </html>
  );
}
