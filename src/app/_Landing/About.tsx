import Image from 'next/image';
import React from 'react';
import site from '@/data/content/site';


const About = () => {
  return (
    <section className="bg-white dark:bg-black text-black dark:text-white py-12 px-4 sm:px-6 md:px-12">
      <h3 className="text-lg font-semibold opacity-80 text-blue-500 dark:text-blue-400">About</h3>
      <h2 className="text-3xl sm:text-4xl font-bold mb-6 sm:mb-8">Me</h2>

      <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        {/* Cartoon Image */}
        <div className="rounded-lg overflow-hidden shadow-lg shrink-0">
          <Image
            src={site.about.image}
            alt={site.about.name}
            width={150}
            height={150}
            className="bg-yellow-400 p-2 sm:w-[200px] sm:h-[200px]"
          />
        </div>

        {/* Info */}
        <div className="flex flex-col justify-center text-center sm:text-left">
          <h3 className="text-2xl sm:text-3xl font-bold">{site.about.name}</h3>
          <p className="max-w-xl text-sm sm:text-md opacity-80 mt-2">{site.about.description}</p>
        </div>
      </div>
    </section>
  );
};

export default About;