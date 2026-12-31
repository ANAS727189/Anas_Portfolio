import type { Ref } from "react";

/*
 * The site's cat, drawn here. rig.ts writes the shapes marked data-r every frame.
 * The silhouette is painted twice (ink outline, then fur) so limbs grow out of one body.
 */
const FUR = "var(--cat-fur)";
const SHADE = "var(--cat-shade)";
const CHEST = "var(--cat-chest)";
const INK = "var(--cat-ink)";
const PINK = "#ff9db0";
const edge = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round", fill: INK } as const;
const line = { fill: "none", stroke: INK, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Head() {
  return (
    <g data-r="head">
      <g data-r="earL">
        <path d="M-17-6C-19-16-17-25-14-26S-6-19-3-14Z" fill={FUR} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M-14-11-14-21-7-14Z" fill={PINK} />
      </g>
      <g data-r="earR">
        <path d="M17-6C19-16 17-25 14-26S6-19 3-14Z" fill={FUR} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M14-11 14-21 7-14Z" fill={PINK} />
      </g>
      <path d="M0-16C12-16 19-9 19 0Q23 5 17 9Q11 15 0 15T-17 9Q-23 5-19 0C-19-9-12-16 0-16Z" fill={FUR} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <g data-r="face">
        <path d="M-4-15-3-9M0-15.5V-8M4-15 3-9" fill="none" stroke={SHADE} strokeWidth="2.2" strokeLinecap="round" />
        <g data-r="eyes">
          {(["L", "R"] as const).map((side) => (
            <g key={side}>
              <ellipse cx={side === "L" ? -7.5 : 7.5} cy="-1" rx="4.4" ry="4.9" fill="#d9e86a" stroke={INK} strokeWidth="1.3" />
              <g data-r={`pupil${side}`}>
                <ellipse rx="2" ry="4" fill="#1a1208" />
                <circle cx="0.9" cy="-1.8" r="1.2" fill="#fff" />
              </g>
            </g>
          ))}
        </g>
        <path data-r="lids" d="M-11.5-1q4 3.4 8 0M3.500-1q4 3.4 8 0" {...line} strokeWidth="1.6" display="none" />
        <path data-r="glad" d="M-11.5 1q4-5 8 0M3.500 1q4-5 8 0" {...line} strokeWidth="1.7" display="none" />
      </g>
      <g data-r="muzzle">
        <path d="M-8 8Q-7 3 0 4.500Q7 3 8 8Q5 13 0 12T-8 8Z" fill={CHEST} />
        <path d="M-2.400 5h4.800L0 7.800Z" fill="#e8607f" stroke="#e8607f" strokeWidth="1" strokeLinejoin="round" />
        <path data-r="smile" d="M0 8q-.6 2.800-3.800 2M0 8q.6 2.800 3.800 2" {...line} strokeWidth="1.1" />
        <ellipse data-r="mouth" cx="0" cy="11.500" rx="3" ry="0" fill="#8c2f45" stroke={INK} strokeWidth="1.1" display="none" />
        <path d="M-9 7-21 5M-9 9.500-20 11.500M9 7 21 5M9 9.500 20 11.500" {...line} strokeWidth="0.7" opacity="0.55" />
      </g>
    </g>
  );
}

export default function PetArt({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} viewBox="-60 -86 120 92" className="cat-art" aria-hidden="true">
      <ellipse data-r="shadow" cx="0" cy="0" rx="32" ry="3.4" fill="#000" opacity="0.13" />
      <g data-r="all">
        {/* Far legs, in shade. */}
        {["leg1", "leg3"].map((n) => (
          <g key={n}>
            <path data-r={n} {...edge} />
            <path data-r={n} fill={SHADE} />
          </g>
        ))}
        <path data-r="tail" {...edge} />
        <path data-r="tail" fill={FUR} />
        <path data-r="rings" fill={SHADE} />
        {/* One silhouette: outline everything, then fill everything. */}
        <path data-r="leg2" {...edge} />
        <path data-r="body" {...edge} />
        <path data-r="leg0" {...edge} />
        <path data-r="body" fill={FUR} />
        <path data-r="chest" fill={CHEST} />
        <path data-r="stripes" fill="none" stroke={SHADE} strokeWidth="3.4" strokeLinecap="round" />
        <path data-r="leg2" fill={FUR} />
        <path data-r="haunch" {...line} strokeWidth="1.2" opacity="0.45" />
        <path data-r="leg0" fill={FUR} />
        {/* The lower foreleg keeps its own edge, so it reads against the chest. */}
        <path data-r="shank" {...edge} strokeWidth="2" />
        <path data-r="shank" fill={FUR} />
        <path data-r="collar" fill="none" stroke="#3b82f6" strokeWidth="3.4" strokeLinecap="round" />
        <circle data-r="bell" r="2.8" fill="#ffd34d" stroke={INK} strokeWidth="0.9" />
        <Head />
      </g>
    </svg>
  );
}

const toy = { className: "cat-toy", "aria-hidden": true } as const;

/** The things the cat plays with. Placed by the engine. */
export function Toys() {
  return (
    <>
      <svg {...toy} data-toy="yarn" viewBox="0 0 32 32" width="28" height="28">
        <circle cx="16" cy="16" r="13" fill="#ec4899" stroke="#831843" strokeWidth="1.5" />
        <path d="M5 11q11 2 17 17M9 6q13 3 18 17M16 3q9 5 12 13M4 18q8 1 12 11M6 24q8-14 20-17" fill="none" stroke="#fbcfe8" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <svg {...toy} data-toy="bowl" viewBox="0 0 40 20" width="40" height="20">
        <path className="c-food" d="M7 9q3-7 7-3 4-6 8-1 6-4 11 4Z" fill="#a9713d" />
        <path d="M3 8h34l-4 9q-1 2-4 2H11q-3 0-4-2Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <svg {...toy} data-toy="bird" viewBox="0 0 30 24" width="30" height="24">
        <path d="M5 13q2-9 11-8 6 1 7 6l5 2-5 2q-3 6-11 5-6-2-7-7Z" fill="#38bdf8" stroke="#075985" strokeWidth="1.3" strokeLinejoin="round" />
        <path className="c-wings" d="M10 12q5-7 10 0-4 5-10 0Z" fill="#0ea5e9" stroke="#075985" strokeWidth="1.1" />
        <circle cx="19" cy="9" r="1.4" fill="#0b1220" />
        <path d="M13 20v4M17 20v4" stroke="#b45309" strokeWidth="1.3" />
      </svg>
      <svg {...toy} data-toy="mouse" viewBox="0 0 38 18" width="36" height="17">
        <path d="M10 13Q1 15 1 8" fill="none" stroke="#e58a9a" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M9 14q0-10 13-10 9 1 15 10Z" fill="#a3a9b5" stroke="#3f4552" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="25" cy="6" r="3.6" fill="#f3b6c2" stroke="#3f4552" strokeWidth="1.2" />
        <circle cx="30" cy="10.500" r="1.2" fill="#111" />
      </svg>
      <svg {...toy} data-toy="feather" viewBox="0 0 20 34" width="20" height="34">
        <path d="M10 1C20 9 19 24 10 29 1 24 0 9 10 1Z" fill="#a78bfa" stroke="#4c1d95" strokeWidth="1.2" />
        <path d="M10 4v29M10 12l5-3M10 18l6-3M10 14l-5-3M10 21l-6-3" fill="none" stroke="#4c1d95" strokeWidth="1" />
      </svg>
      <svg {...toy} data-toy="string" viewBox="0 0 100 2" width="100" height="2" preserveAspectRatio="none">
        <path d="M0 1H100" stroke="#9ca3af" strokeWidth="1.2" />
      </svg>
      <svg {...toy} data-toy="box" viewBox="0 0 96 46" width="96" height="46">
        <path d="M6 10h84v34H6Z" fill="#c99a63" stroke="#6b4a26" strokeWidth="2" strokeLinejoin="round" />
        <path d="M6 10 0 2h22l8 8M90 10l6-8H74l-8 8" fill="#dcb27d" stroke="#6b4a26" strokeWidth="2" strokeLinejoin="round" />
        <path d="M38 24h20M48 24v12" stroke="#6b4a26" strokeWidth="2" opacity="0.5" />
      </svg>
      <span {...toy} data-toy="dot" />
    </>
  );
}
