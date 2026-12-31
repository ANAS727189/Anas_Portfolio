// Content lives in ../content/projects.json and is edited from /admin.
import projectsJson from '../content/projects.json'

export interface ProjectData {
  id?: string
  title: string
  image?: string
  description: string
  features: string[]
  technologies: string[]
  liveLink?: string
  githubLink?: string
  /** In-browser demo, a path under /lab/. */
  labPath?: string
  weeklyRank?: 1 | 2 | 3
  weeklyTrend?: 'up' | 'down' | 'steady' | 'new'
  weeklyDelta?: number
}

export const projectsData = projectsJson as ProjectData[];
