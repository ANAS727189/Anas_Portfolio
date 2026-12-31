"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const PetStage = dynamic(() => import("./PetStage"), { ssr: false });

/** The one cat on the site. Loaded after the page has had its turn. */
export default function SitePet() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(timer);
  }, []);

  if (!ready || pathname.startsWith("/admin")) return null;
  return <PetStage pathname={pathname} />;
}
