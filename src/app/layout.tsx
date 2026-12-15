import type { Metadata } from "next";
import localFont from "next/font/local";
import { Loader } from "@/components/Intro";
import { Nav } from "@/components/Nav";
import { SmoothScroll } from "@/components/SmoothScroll";
import { QueuedScrollReveal } from "@/components/QueuedScrollReveal";
import { ProjectTransition } from "@/components/ProjectTransition";
import "./globals.css";

const archivo = localFont({ src: "../fonts/ArchivoBlack-Regular.ttf", weight: "900", variable: "--font-archivo", display: "swap" });
const dmSans = localFont({ src: "../fonts/DMSans-VF.ttf", weight: "100 1000", variable: "--font-dm-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Oddcelo — Motion Designer",
  description: "Digital art, films & advertising. Motion design, 3D and AI motion graphics, based in Dubai.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${dmSans.variable}`}>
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
