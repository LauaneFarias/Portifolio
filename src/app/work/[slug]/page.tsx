import { notFound } from "next/navigation";
import { works } from "@/lib/work";
import { ProjectPage } from "@/components/ProjectPage";

export function generateStaticParams() {
  return works.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const work = works.find((item) => item.slug === slug);
  return { title: work ? `${work.client} — ${work.tag} | Oddcelo` : "Project not found" };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = works.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  return <ProjectPage work={works[index]} next={works[(index + 1) % works.length]} />;
}
