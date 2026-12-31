'use client'

import React from 'react'
import Image from 'next/image'
import { Code2, Github, Globe } from 'lucide-react'
import BackButton from '@/components/BackButton'
import TryLive from '@/components/lab/TryLive'
import type { JSX } from 'react'
import {
  SiReact,
  SiNextdotjs,
  SiNodedotjs,
  SiExpress,
  SiExpress as SiExpressjs,
  SiTypescript,
  SiTailwindcss,
  SiMongodb,
  SiPython,
  SiGo,
  SiSolidity,
  SiJavascript,
  SiHtml5,
  SiCss3,
  SiEthereum,
  SiAppwrite,
  SiCloudinary,
  SiFfmpeg,
  SiStripe,
  SiPytorch,
  SiDaisyui,
  SiC,
  SiChartdotjs,
  SiRedis,
  SiFlask,
  SiGnubash,
  SiDocker,
  SiElectron,
  SiFastapi,
  SiFirebase,
  SiGithubactions,
  SiGit,
  SiGrafana,
  SiRedux,
  SiRust,
  SiScikitlearn,
  SiSolana,
  SiSocketdotio,
  SiVercel,
  SiVite,
  SiPrisma,
  SiFramer,
  SiSqlite,
  SiClerk,
} from 'react-icons/si'
import { useProjectsCatalog } from '@/lib/useProjectsCatalog'

const techIcons: Record<string, JSX.Element> = {
  'React.js': <SiReact size={18} />,
  'Next.js': <SiNextdotjs size={18} />,
  'Node.js': <SiNodedotjs size={18} />,
  'Express': <SiExpress size={18} />,
  'Express.js': <SiExpressjs size={18} />,
  'TypeScript': <SiTypescript size={18} />,
  Typescript: <SiTypescript size={18} />,
  'Tailwind CSS': <SiTailwindcss size={18} />,
  TailwindCSS: <SiTailwindcss size={18} />,
  MongoDB: <SiMongodb size={18} />,
  Python: <SiPython size={18} />,
  Python3: <SiPython size={18} />,
  Go: <SiGo size={18} />,
  Solidity: <SiSolidity size={18} />,
  JavaScript: <SiJavascript size={18} />,
  'HTML/CSS': <SiHtml5 size={18} />,
  HTML: <SiHtml5 size={18} />,
  CSS: <SiCss3 size={18} />,
  Ethereum: <SiEthereum size={18} />,
  Appwrite: <SiAppwrite size={18} />,
  Cloudinary: <SiCloudinary size={18} />,
  FFmpeg: <SiFfmpeg size={18} />,
  Stripe: <SiStripe size={18} />,
  PyTorch: <SiPytorch size={18} />,
  DaisyUI: <SiDaisyui size={18} />,
  C: <SiC size={18} />,
  'Chart.js': <SiChartdotjs size={18} />,
  Redis: <SiRedis size={18} />,
  Flask: <SiFlask size={18} />,
  FastAPI: <SiFastapi size={18} />,
  Firebase: <SiFirebase size={18} />,
  Docker: <SiDocker size={18} />,
  Electron: <SiElectron size={18} />,
  Vercel: <SiVercel size={18} />,
  Solana: <SiSolana size={18} />,
  Rust: <SiRust size={18} />,
  Redux: <SiRedux size={18} />,
  'GitHub Actions': <SiGithubactions size={18} />,
  'Git internals': <SiGit size={18} />,
  Grafana: <SiGrafana size={18} />,
  'Scikit-learn': <SiScikitlearn size={18} />,
  'Socket.io': <SiSocketdotio size={18} />,
  'Judge0 API': <SiGnubash size={18} />,
  LLVM: <SiGnubash size={18} />,
  'SHA-1': <SiGnubash size={18} />,
  Zlib: <SiGnubash size={18} />,
  CLI: <SiGnubash size={18} />,
  watchdog: <SiPython size={18} />,
  tqdm: <SiPython size={18} />,
  colorama: <SiPython size={18} />,
  'Ethers.js': <SiEthereum size={18} />,
  Wagmi: <SiEthereum size={18} />,
  OpenZeppelin: <SiEthereum size={18} />,
  Vite: <SiVite size={18} />,
  Auth0: <SiNodedotjs size={18} />,
  Leaflet: <SiReact size={18} />,
  Recharts: <SiChartdotjs size={18} />,
  recharts: <SiChartdotjs size={18} />,
  Mongoose: <SiMongodb size={18} />,
  'Gemini-api': <SiPython size={18} />,
  shadcn: <SiReact size={18} />,
  Clerk: <SiClerk size={18} />,
  'Prisma': <SiPrisma size={18} />,
  'Framer Motion': <SiFramer size={18} />,
  'SQLite': <SiSqlite size={18} />,
  'Cobra': <SiGo size={18} />,
  'SERP-API': <SiPython size={18} />,
  'Crunchbase API': <SiPython size={18} />,
  Zustand: <SiReact size={18} />,
  Nodejs: <SiNodedotjs size={18} />,
  ExpressJS: <SiExpressjs size={18} />,
  FAISS: <SiPython size={18} />,
  LangChain: <SiPython size={18} />,
  Pygame: <SiPython size={18} />,
  PyInstaller: <SiPython size={18} />,
  Kestra: <SiPython size={18} />,
}

const techIconAliases: Record<string, string> = {
  tailwindcss: 'Tailwind CSS',
  typescript: 'TypeScript',
  nodejs: 'Node.js',
  expressjs: 'Express.js',
  recharts: 'Recharts',
  python3: 'Python3',
}

const getTechIcon = (tech: string): JSX.Element => {
  const alias = techIconAliases[tech.toLowerCase()]
  return techIcons[tech] || (alias ? techIcons[alias] : undefined) || <Code2 size={18} />
}

const ProjectsPageClient = () => {
  const { allProjects } = useProjectsCatalog()

  return (
    <section className="max-w-5xl mx-auto px-4 py-10 bg-white dark:bg-black text-gray-900 dark:text-white">
      <BackButton className="mb-6" />

      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white">Projects</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          My projects and work across different technologies and domains.
        </p>
        <div className="h-px bg-gray-200 dark:bg-gray-800 mt-6"></div>
      </div>

      <div className="flex items-center gap-2 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">All Projects</h3>
        <span className="text-gray-500 dark:text-gray-400 font-normal">({allProjects.length} projects)</span>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
        {allProjects.map((project) => (
          <div
            key={project.id || project.title}
            className="rounded-2xl p-[1px] hover:scale-[1.02] transition-transform duration-200 bg-gray-200 dark:bg-black"
          >
            <div className="bg-white dark:bg-black rounded-2xl overflow-hidden flex flex-col h-full shadow-md dark:shadow-none border border-transparent dark:border-gray-700">
              {project.image && (
                <div className="relative w-full h-48">
                  <Image src={project.image} alt={project.title} fill className="object-cover" />
                </div>
              )}

              <div className="p-6 flex flex-col flex-grow">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="text-xl font-semibold text-gray-900 dark:text-white">{project.title}</h4>
                  <div className="flex gap-3">
                    {project.liveLink && (
                      <a
                        href={project.liveLink}
                        aria-label={`${project.title} live link`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                      >
                        <Globe size={20} aria-hidden="true" />
                      </a>
                    )}
                    {project.githubLink && (
                      <a
                        href={project.githubLink}
                        aria-label={`${project.title} GitHub repository`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                      >
                        <Github size={20} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>

                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 flex-grow">{project.description}</p>

                <div className="mt-auto">
                  <p className="text-gray-700 dark:text-gray-300 text-sm font-medium mb-2">Technologies</p>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies?.slice(0, 6).map((tech) => (
                      <span
                        key={tech}
                        className="bg-gray-100 dark:bg-gray-800 text-xs px-2.5 py-1 rounded-md text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
                      >
                        {getTechIcon(tech)}
                        {tech}
                      </span>
                    ))}
                  </div>
                  <TryLive path={project.labPath} title={project.title} className="mt-4" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default ProjectsPageClient
