import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { ExperienceItem } from "@/data/experience/experience";

const ICONS: Record<string, string> = {
  "React": "react.svg",
  "Next.js": "nextjs.svg",
  "Tailwind CSS": "tailwind.svg",
  "Figma": "figma.svg",
  "Node.js": "nodejs.svg",
  "Express": "express.svg",
  "MongoDB": "mongodb.png",
  "Socket.io": "socketio.svg",
  "TypeScript": "typescript.svg",
  "AWS": "aws.png",
  "Firebase": "firebase.png",
  "Docker": "docker.svg",
  "Jest": "jest.png",
  "Postman": "postman.webp",
  "Git": "git.png",
  "NestJS": "nestjs.svg",
  "GraphQL": "graphql.svg",
  "Python": "python.svg",
  "PostgreSQL": "postgresql.svg",
  "Elasticsearch": "elasticsearch.svg",
  "GitLab": "gitlab.svg"
};

/** Black marks that would vanish on a dark chip. */
const DARK_ICONS = new Set(["Express", "Next.js", "Socket.io"]);

export default function ExperienceTimeline({ items }: { items: ExperienceItem[] }) {
  return (
    <ol className="space-y-6 sm:space-y-8">
      {items.map((item) => (
        <li
          key={`${item.companyName}-${item.duration}`}
          className="relative sm:pl-16 sm:before:absolute sm:before:-bottom-8 sm:before:left-6 sm:before:top-14 sm:before:w-px sm:before:bg-gray-200 sm:last:before:hidden dark:sm:before:bg-gray-800"
        >
          <article className="rounded-xl border border-gray-200 p-4 transition-colors hover:border-gray-400 sm:p-5 dark:border-gray-800 dark:hover:border-gray-600">
            <header className="flex items-start gap-3">
              {item.logo && (
                // White tile: brand marks stay legible in both themes.
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 sm:absolute sm:left-0 sm:top-0 dark:border-gray-700">
                  <Image src={item.logo} alt="" width={36} height={36} className="h-full w-full object-contain" />
                </span>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h4 className="text-lg font-semibold leading-tight sm:text-xl">
                    {item.link ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline-offset-4 hover:underline hover:decoration-wavy"
                      >
                        {item.companyName}
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-gray-400" />
                      </a>
                    ) : (
                      item.companyName
                    )}
                  </h4>
                  <p className="text-gray-600 dark:text-gray-400">{item.position}</p>
                </div>
                <p className="text-sm text-gray-500 sm:text-right dark:text-gray-400">
                  <span className="whitespace-nowrap">{item.duration}</span>
                  {item.type && (
                    <span className="sm:block">
                      <span className="sm:hidden"> · </span>
                      {item.type}
                    </span>
                  )}
                </p>
              </div>
            </header>

            <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-gray-600 dark:text-gray-300">
              {item.description.map((point) => (
                <li key={point} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <ul aria-label="Technologies" className="mt-4 flex flex-wrap gap-1.5">
              {item.technologies.map((tech) => (
                <li
                  key={tech}
                  className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                >
                  {ICONS[tech] && (
                    <Image
                      src={`/techstack/${ICONS[tech]}`}
                      alt=""
                      width={14}
                      height={14}
                      className={`h-3.5 w-3.5 object-contain ${DARK_ICONS.has(tech) ? "dark:invert" : ""}`}
                    />
                  )}
                  {tech}
                </li>
              ))}
            </ul>
          </article>
        </li>
      ))}
    </ol>
  );
}
