import type { Ref } from "react";

export type Pose = "sit" | "walk" | "sleep";

const FUR = "fill-[var(--cat-fur)]";
const SHADE = "fill-[var(--cat-shade)]";
const INK = "stroke-[var(--cat-ink)]";

/** The site's cat, drawn here. Colours come from the --cat-* variables in globals.css. */
export default function PetArt({ pose, happy, ref }: { pose: Pose; happy: boolean; ref?: Ref<SVGSVGElement> }) {
  const asleep = pose === "sleep";
  return (
    <svg
      ref={ref}
      viewBox="0 0 100 92"
      className={`pet-art pet-${pose} block h-full w-full overflow-visible`}
      aria-hidden="true"
    >
      <ellipse cx="50" cy="88" rx="32" ry="4" fill="#000" opacity="0.12" />

      {asleep ? (
        <g className="pet-breathe">
          <path d="M16 86C12 58 34 46 58 49S92 70 86 86Z" className={FUR} />
          <path d="M55 55q14 1 21 12M50 62q10 0 16 7" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-[var(--cat-shade)]" />
        </g>
      ) : (
        <>
          <path
            d="M70 80C94 82 96 60 86 48"
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            className="pet-tail stroke-[var(--cat-fur)]"
          />
          {pose === "walk" &&
            [34, 66].map((x, i) => (
              <rect key={x} x={x - 4} y="72" width="9" height="16" rx="4.5" className={`${SHADE} ${i ? "pet-leg-b" : "pet-leg-a"}`} />
            ))}
          <g className="pet-breathe">
            <path d="M28 86C24 58 36 46 50 46S76 58 72 86Z" className={FUR} />
            <path d="M41 58q9 7 18 0 0 17-9 20-9-3-9-20Z" className="fill-[var(--cat-chest)]" />
          </g>
          {[42, 58].map((x, i) => (
            <g key={x} className={pose === "walk" ? (i ? "pet-leg-a" : "pet-leg-b") : undefined}>
              <rect x={x - 6} y="72" width="12" height="16" rx="6" className={FUR} />
              <path d={`M${x - 2} 84v3M${x + 2} 84v3`} strokeWidth="1.2" strokeLinecap="round" className={INK} opacity="0.5" />
            </g>
          ))}
        </>
      )}

      {/* Head: tucked down and to the side when asleep. */}
      <g className="pet-head" style={{ transform: asleep ? "translate(-15px, 26px) rotate(-10deg)" : undefined }}>
        <g className="pet-ear">
          <path d="M26 30 27 5Q28 2 31 4L47 17Z" className={FUR} />
          <path d="M30 25 31 11l10 8Z" fill="#f29ab0" />
        </g>
        <path d="M74 30 73 5Q72 2 69 4L53 17Z" className={FUR} />
        <path d="M70 25 69 11l-10 8Z" fill="#f29ab0" />
        <path d="M50 13C70 13 80 25 80 37S68 57 50 57 20 49 20 37 30 13 50 13Z" className={FUR} />
        <path d="M45 15l1 8M50 14v10M55 15l-1 8" strokeWidth="2.4" strokeLinecap="round" className="stroke-[var(--cat-shade)]" />

        {asleep || happy ? (
          <path
            d={happy ? "M32 37q6-8 12 0M56 37q6-8 12 0" : "M32 35q6 6 12 0M56 35q6 6 12 0"}
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={INK}
          />
        ) : (
          <g className="pet-eyes">
            {[38, 62].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy="35" rx="6.5" ry="7.5" fill="#f6c945" />
                <g className="pet-pupil">
                  <ellipse cx={x} cy="35.5" rx="3.4" ry="5.6" fill="#141414" />
                  <circle cx={x + 1.6} cy="32.6" r="1.6" fill="#fff" />
                </g>
              </g>
            ))}
          </g>
        )}

        <ellipse cx="29" cy="45" rx="5" ry="3" fill="#f29ab0" opacity={happy ? 0.75 : 0.25} />
        <ellipse cx="71" cy="45" rx="5" ry="3" fill="#f29ab0" opacity={happy ? 0.75 : 0.25} />
        <path d="M47 43h6l-3 3.5Z" fill="#f29ab0" />
        <path d="M50 46.500q-1 4-5.500 3M50 46.500q1 4 5.500 3" fill="none" strokeWidth="1.6" strokeLinecap="round" className={INK} />
        <path d="M30 42 13 39M30 47l-16 3M70 42l17-3M70 47l16 3" strokeWidth="1" strokeLinecap="round" className={INK} opacity="0.55" />
      </g>

      {asleep ? (
        <path d="M84 84C70 94 40 92 30 84" fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-[var(--cat-shade)]" />
      ) : (
        <>
          <path d="M33 54q17 9 34 0" fill="none" strokeWidth="4" strokeLinecap="round" stroke="#3b82f6" />
          <circle cx="50" cy="60" r="3.6" fill="#f6c945" />
        </>
      )}
    </svg>
  );
}
