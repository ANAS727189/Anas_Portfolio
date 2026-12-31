"use client";
import React, { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const currentYear = () => new Date().getFullYear();

const Footer = () => {
  // Pages are prerendered, so the browser corrects the build-time year after hydration.
  const year = useSyncExternalStore(subscribe, currentYear, currentYear);

  return (
    <footer className="flex flex-col items-center justify-center gap-2 py-6 text-sm text-black dark:text-white bg-white dark:bg-black">
      <span>Designed and developed by Anas</span>
      <span suppressHydrationWarning>© {year}. All rights reserved.</span>
    </footer>
  );
};

export default Footer;
