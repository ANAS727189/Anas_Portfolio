import { Button } from '@/components/ui/button'
import Link from 'next/link'
import React from 'react'
import { experienceData } from '@/data/experience/experience'
import ExperienceTimeline from '@/components/ExperienceTimeline'

const Experience = () => {
  return (
    <section id="work" className="bg-white dark:bg-black text-gray-900 dark:text-white py-6 sm:py-8 px-4 sm:px-6">
      <span className="text-sm sm:text-md uppercase tracking-wide text-blue-500 dark:text-blue-400 font-semibold">
        Featured
      </span>
      <h3 className="text-3xl sm:text-4xl font-bold mt-1 mb-4 sm:mb-6 text-gray-900 dark:text-white">Experience</h3>

      <ExperienceTimeline items={experienceData.slice(0, 2)} />

      <div className="mt-4 sm:mt-6 flex justify-center">
        <Link href="/work-experience">
          <Button
            variant="outline"
            className="px-4 sm:px-6 py-3 sm:py-5 text-sm sm:text-base text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Show all work experiences
          </Button>
        </Link>
      </div>
    </section>
  )
}

export default Experience