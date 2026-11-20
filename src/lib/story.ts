// Copy and facts for the Story chapters (About, Numbers, Journey, What I do).
// PLACEHOLDER: every value marked "TODO" is invented to show the layout. Replace it with the real fact before launch.

export const about = {
  heading: ["Motion", "Designer"],
  // TODO: rewrite in your own words.
  body:
    "I'm Oddcelo, a Brazilian motion designer based in Dubai. I write, storyboard and animate films for brands, mixing 2D, 3D and AI-driven motion. Every frame is built to be felt before it is understood.",
};

export type Stat = { label: string; value: number; suffix?: string };
export const numbers: Stat[] = [
  { label: "Animating since", value: 2015 }, // TODO: real start year
  { label: "Films delivered", value: 150, suffix: "+" }, // TODO: real count
  { label: "Global brands", value: 12, suffix: "+" }, // Amazon, Microsoft, Puma, Cartier, Netflix, Nike… (count from the work list)
];

// `slug` shows that film's poster beside the milestone (see src/lib/work.ts).
export type Milestone = { year: string; label: string; text: string; slug?: string };
export const journey: Milestone[] = [
  { year: "2015", label: "First frame", text: "Started animating in Brazil, one loop at a time." }, // TODO
  { year: "2018", label: "Agency life", text: "Joined the studio world: briefs, pitches and late renders." }, // TODO
  { year: "2021", label: "Dubai", text: "Moved to Dubai and went independent." }, // TODO
  { year: "2023", label: "Netflix", text: "Animated Tudum for Netflix.", slug: "netflix-tudum" }, // TODO: year
  { year: "2024", label: "Nike", text: "Built DAMN5 with Nike.", slug: "nike-damn5" }, // TODO: year
  { year: "2026", label: "Now", text: "Pushing AI motion and 3D into every brief." }, // TODO
];

export const services = ["Scripting", "Storyboard", "AI motion graphics", "3D design", "Animation", "Art direction"];
