'use client'

import { useMemo } from 'react'
import { projectsData, type ProjectData } from '@/data/projects/projects'

export { isAllowedImageSrc } from './admin/images'

export const getProjectKey = (project: ProjectData): string => project.id || project.title

// Committed content only (edited from /admin), so server and client render the same thing.
export const useProjectsCatalog = () =>
  useMemo(
    () => ({
      allProjects: projectsData,
      topThree: projectsData
        .filter((project) => project.weeklyRank)
        .sort((a, b) => (a.weeklyRank ?? 99) - (b.weeklyRank ?? 99))
        .slice(0, 3),
    }),
    []
  )
