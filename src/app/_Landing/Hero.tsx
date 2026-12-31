"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { Album, MessagesSquare, Trophy, Sparkles } from "lucide-react";
import { socialLinks, techBadges } from "@/config/Hero";
import site from "@/data/content/site";
import AdminDoor from "@/components/cat/AdminDoor";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Constellation from "@/components/Constellation";

// ─── Hero ────────────────────────────────────────────────────────────────────
// Avatar clicks needed to reach the admin sign-in.
const DOOR_CLICKS = 10;
const HIGHLIGHTS = {
  trophy: {
    icon: Trophy,
    style: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700/50",
  },
  sparkles: {
    icon: Sparkles,
    style: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-700/50",
  },
};

const Hero = () => {
  const router = useRouter();
  const [clicks, setClicks] = useState(0);
  const { hero } = site;

  useEffect(() => {
    if (clicks >= DOOR_CLICKS) router.push("/admin");
  }, [clicks, router]);

  return (
    <section className="relative flex w-full flex-col items-center text-center mt-1 space-y-6 pb-20 overflow-hidden">
      {/* ── Particle background ── */}
      <Constellation nodeCount={95} maxDist={0.22} />

      {/* ── Avatar ── */}
      <div className="relative z-10">
        <button
          type="button"
          onClick={() => setClicks((n) => n + 1)}
          className="block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="Profile image"
        >
          <Image
            src={hero.avatar}
            alt={hero.name}
            width={110}
            height={110}
            className="size-32 rounded-full dark:bg-yellow-300 bg-blue-300 border-4"
          />
        </button>
        <div className="absolute bottom-0 left-full ml-2">
          <AdminDoor clicks={clicks} required={DOOR_CLICKS} />
        </div>
      </div>

      {/* ── Headline ── */}
      <h1 className="text-5xl font-bold relative z-10">
        Hi, I'm {hero.name} ~{" "}
        <span className="text-gray-400">{hero.headline}</span>
      </h1>

      {/* ── Description ── */}
      <div className="max-w-2xl text-gray-500 leading-relaxed text-2xl relative z-10">
        <p>
          {hero.intro}{" "}
          {techBadges.map((tech, idx) => (
            <React.Fragment key={idx}>
              <span className="inline-flex items-center gap-2 font-bold bg-gray-800 px-2 py-1 rounded-sm text-xl text-gray-200">
                <Image src={tech.src} alt="" width={20} height={20} />
                {tech.label}
              </span>
              {idx < techBadges.length - 2 && (
                <span className="mx-2 text-gray-400">,</span>
              )}
              {idx === techBadges.length - 2 && (
                <span className="mx-2 text-gray-400"> and </span>
              )}
            </React.Fragment>
          ))}{" "}
          {hero.outro}
        </p>

        <div className="gap-3 mt-3 flex flex-wrap justify-center">
          {hero.highlights.map((highlight) => {
            const { icon: Icon, style } = HIGHLIGHTS[highlight.icon as keyof typeof HIGHLIGHTS];
            return (
              <span
                key={highlight.text}
                className={`inline-flex items-center gap-2 text-sm font-semibold px-3 py-1.5 rounded-full border ${style}`}
              >
                <Icon size={15} aria-hidden="true" /> {highlight.text}
              </span>
            );
          })}
        </div>
      </div>

      {/* ── Buttons ── */}
      <div className="flex gap-5 relative z-10">
        <a
          href={hero.resumeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button
            className="flex items-center gap-2 px-6 py-6 text-lg dark:bg-white dark:text-black"
            variant="outline"
          >
            <Album className="h-6 w-6" aria-hidden="true" /> Resume / CV
          </Button>
        </a>
        <Link href="/contact">
          <Button
            className="flex items-center gap-2 px-6 py-6 text-lg bg-black text-white"
            variant="outline"
          >
            <MessagesSquare className="h-6 w-6" aria-hidden="true" /> Get in touch
          </Button>
        </Link>
      </div>

      {/* ── Social Icons ── */}
      <TooltipProvider delayDuration={100}>
        <div className="flex gap-6 mt-4 relative z-10">
          {socialLinks.map((link) => (
            <Tooltip key={link.label}>
              <TooltipTrigger asChild>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.label}
                  className={`transition-colors duration-300 ${link.hoverColor}`}
                >
                  <link.icon className="h-7 w-7" aria-hidden="true" />
                </a>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-sm">
                {link.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>
    </section>
  );
};

export default Hero;