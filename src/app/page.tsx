import Hero from "./_Landing/Hero";
import Experience from "./_Landing/Experience";
import Project from "./_Landing/Project";
import OpenSource from "./_Landing/OpenSource";
import Achievements from "./_Landing/Achievements";
import Skills from "./_Landing/Skills";
import Blog from "./_Landing/Blog";
import About from "./_Landing/About";
import Profile from "./_Landing/Profile";
import Contact from "./_Landing/Contact";
import { generateMetadata as getMeta } from "@/config/Meta";

// Refresh GitHub/LeetCode data at most once an hour.
export const revalidate = 3600;

export async function generateMetadata() {
  return getMeta("/");
}

export default function Home() {
  return (
    <div>
      <Hero />

      <Experience />

      <Project />

      <OpenSource />

      <Achievements />

      <Skills />

      <About />

      <Blog />

      <Profile />

      <Contact />
    </div>
  );
}