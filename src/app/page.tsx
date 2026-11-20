import { About } from "@/components/sections/About";
import { Clients } from "@/components/sections/Clients";
import { Hero } from "@/components/sections/Hero";
import { Work } from "@/components/sections/Work";

import { Contact } from "@/components/sections/Contact";

export default function Home() {
  return <main><Hero /><About /><Clients overlap /><Work /><Contact overlap={false} /></main>;
}
