import React from 'react'
import { experienceData } from '@/data/experience/experience'
import ExperienceTimeline from '@/components/ExperienceTimeline'
import BackButton from '@/components/BackButton'
import { generateMetadata as getMeta } from "@/config/Meta";

export async function generateMetadata() {
  return getMeta("/work-experience");
}

const Page = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 bg-white dark:bg-black text-gray-900 dark:text-white">
      <BackButton className="mb-6" />

      {/* Main Heading */}
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold text-gray-900 dark:text-white">Work Experience</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          My work experiences across different companies and roles.
        </p>
        <div className="h-px bg-gray-200 dark:bg-gray-800 mt-6"></div>
      </div>

      {/* All Experiences */}
      <h3 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6">
        All Experiences
        <span className="text-gray-500 dark:text-gray-400 font-normal"> ({experienceData.length} experiences)</span>
      </h3>

      <ExperienceTimeline items={experienceData} />
    </div>
  )
}

export default Page