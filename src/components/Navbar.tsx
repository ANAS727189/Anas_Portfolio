"use client";
import { Menu, Moon, Sun, SquareTerminal, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const NAV_LINKS = [
  { id: "work", label: "Work" },
  { id: "projects", label: "Projects" },
  { id: "open-source", label: "OSS" },
  { id: "skills", label: "Skills" },
  { id: "achievements", label: "Achievements" },
  { id: "blogs", label: "Blogs" },
];

const LINK_CLASS =
  "cursor-pointer transition-all duration-300 ease-in-out hover:underline hover:decoration-wavy hover:underline-offset-4";

// The <html> class is the source of truth, so changes made elsewhere (terminal) show up here.
const subscribeTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const readTheme = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");

const Navbar = () => {
  const pathname = usePathname();
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => null);
  // Remembers which page the menu was opened on, so navigating away closes it.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const menuOpen = openedOn === pathname;
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("theme") || "light";
    document.documentElement.classList.toggle("dark", saved === "dark");
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setOpenedOn(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      menuButtonRef.current?.focus();
    };
    const onOutside = (e: Event) => {
      if (!navRef.current?.contains(e.target as Node)) close();
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    desktop.addEventListener("change", close);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
      desktop.removeEventListener("change", close);
    };
  }, [menuOpen]);

  const handleToggle = () => {
    const next = readTheme() === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  // On the homepage, smooth scroll in place. Elsewhere, let <Link> go to "/#section".
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    setOpenedOn(null);
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || pathname !== "/") return;
    const section = document.getElementById(sectionId);
    if (section) {
      e.preventDefault();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    }
  };

  const current = "aria-[current=page]:underline aria-[current=page]:decoration-wavy aria-[current=page]:underline-offset-4";

  const renderLinks = (className: string) => (
    <>
      {NAV_LINKS.map(({ id, label }) => (
        <Link key={id} href={`/#${id}`} onClick={(e) => handleNavClick(e, id)} className={className}>
          {label}
        </Link>
      ))}
      <Link
        href="/lab"
        onClick={() => setOpenedOn(null)}
        aria-current={pathname.startsWith("/lab") ? "page" : undefined}
        className={`${className} ${current}`}
      >
        Lab
      </Link>
      <Link
        href="/status"
        onClick={() => setOpenedOn(null)}
        aria-current={pathname === "/status" ? "page" : undefined}
        className={`${className} ${current}`}
      >
        Status
      </Link>
    </>
  );

  const iconButton = "flex h-9 w-9 items-center justify-center rounded-md";

  return (
    <nav ref={navRef} aria-label="Main" className="sticky top-0 z-30 rounded-md py-4 backdrop-blur-sm">
      <div className="flex items-center justify-between px-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <Link href="/" aria-label="Home">
            <Image
              src="/my-cartoon.png"
              alt=""
              width={48}
              height={48}
              className="h-12 w-12 rounded-md border border-gray-200 bg-blue-300 transition-all duration-300 ease-in-out hover:scale-90 dark:bg-yellow-300"
            />
          </Link>

          {/* Links */}
          <div className="hidden items-center gap-3 md:flex lg:gap-4">{renderLinks(LINK_CLASS)}</div>
        </div>

        {/* Right side - terminal, theme, menu */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setOpenedOn(null);
              window.dispatchEvent(new CustomEvent("open-terminal"));
            }}
            aria-label="Open terminal"
            aria-keyshortcuts="`"
            title="Terminal ( ` )"
            className={iconButton}
          >
            <SquareTerminal className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleToggle}
            disabled={!theme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className={iconButton}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpenedOn(menuOpen ? null : pathname)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label="Menu"
            className={`${iconButton} md:hidden`}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!menuOpen}
        className="absolute inset-x-3 top-full max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-md border border-gray-200 bg-white px-4 py-2 shadow-lg dark:border-gray-800 dark:bg-black md:hidden"
      >
        <div className="grid grid-cols-2 gap-x-4">{renderLinks(`${LINK_CLASS} py-2.5`)}</div>
      </div>
    </nav>
  );
};

export default Navbar;
