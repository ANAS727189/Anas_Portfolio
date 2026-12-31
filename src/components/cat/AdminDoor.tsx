import ThemedCat from "./ThemedCat";

/** What the guard says as the visitor gets closer to the hidden door. */
function reaction(clicks: number, required: number) {
  if (clicks <= 0) return "";
  if (clicks >= required) return "go on, then.";
  if (clicks === required - 1) return "…fine. one more.";
  const progress = clicks / required;
  if (progress < 0.3) return "mrrp?";
  if (progress < 0.6) return "nothing back here.";
  return "hey. paws off.";
}

export default function AdminDoor({ clicks, required }: { clicks: number; required: number }) {
  const progress = required > 0 ? Math.min(Math.max(clicks / required, 0), 1) : 0;
  const open = progress >= 1;
  const line = reaction(clicks, required);

  return (
    <div className="pointer-events-none relative inline-block h-16 w-[72px] select-none">
      <p role="status" className="absolute bottom-full left-1/2 w-28 -translate-x-1/2 text-center">
        {line && (
          <span className="inline-block rounded-md border border-gray-200 bg-white px-2 py-0.5 text-xs leading-snug text-gray-600 dark:border-gray-800 dark:bg-black dark:text-gray-300">
            {line}
          </span>
        )}
      </p>

      {/* The door only shows itself as the visitor closes in. */}
      <svg
        viewBox="0 0 36 56"
        width="36"
        height="56"
        className="absolute bottom-1 right-0 text-gray-500 transition-opacity duration-300"
        style={{ opacity: 0.25 + progress * 0.75 }}
        aria-hidden="true"
      >
        <path d="M2 56V18a16 16 0 0 1 32 0v38" fill="none" stroke="currentColor" strokeWidth="2" />
        {open ? (
          <>
            <path d="M5 56V18a13 13 0 0 1 26 0v38Z" className="fill-yellow-300" />
            <path d="M5 56V18l8 5v33Z" fill="currentColor" />
          </>
        ) : (
          <>
            <path d="M5 56V18a13 13 0 0 1 26 0v38Z" fill="currentColor" opacity="0.2" />
            <circle cx="26" cy="36" r="2" fill="currentColor" />
          </>
        )}
      </svg>

      <span
        className="absolute bottom-0 block transition-[left,transform] duration-300 motion-reduce:transition-none"
        style={{ left: open ? -10 : 8, transform: `scale(${1 + (open ? 0 : progress * 0.18)})`, transformOrigin: "bottom" }}
        aria-hidden="true"
      >
        {/* Re-keyed per click so the startled hop replays. */}
        <span key={clicks} className={clicks > 0 && !open ? "nk-hop block" : "block"}>
          <ThemedCat pose={progress >= 0.6 && !open ? "walk" : "sit"} size={52} />
        </span>
      </span>
    </div>
  );
}
