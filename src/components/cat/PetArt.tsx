import type { Ref } from "react";

/*
 * The site's cat, drawn here. Four rigs share one SVG (front, side, loaf, sleep);
 * cat.css shows the one named by data-pose on the root, so changing pose never re-renders.
 * Ground is y=94, the middle is x=60, and the side rig faces right.
 */
const FUR = "var(--cat-fur)";
const SHADE = "var(--cat-shade)";
const CHEST = "var(--cat-chest)";
const INK = "var(--cat-ink)";
const PINK = "#ff9db0";
const line = { fill: "none", stroke: INK, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const skin = { fill: FUR, stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" } as const;

function Head() {
  return (
    <g className="c-head">
      <g className="c-ear">
        <path d="M-27-8C-29-22-27-33-23-34S-11-27-7-21Z" {...skin} />
        <path d="M-22-13-22-27-12-20Z" fill={PINK} />
      </g>
      <path d="M27-8C29-22 27-33 23-34S11-27 7-21Z" {...skin} />
      <path d="M22-13 22-27 12-20Z" fill={PINK} />
      <path d="M0-24C21-24 32-12 32 3S20 23 0 23-32 18-32 3-21-24 0-24Z" {...skin} />
      <path d="M-20 14Q-12 3 0 7Q12 3 20 14Q11 22 0 22T-20 14Z" fill={CHEST} />
      <path d="M-7-22-5-14M0-23V-13M7-22 5-14" fill="none" stroke={SHADE} strokeWidth="3.4" strokeLinecap="round" />

      <g className="c-eyes-open">
        <g className="c-blink">
          {[-13, 13].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="-1" rx="6.6" ry="7.6" fill={INK} />
              <g className="c-pupil">
                <circle cx={x + 2} cy="-4" r="2.7" fill="#fff" />
                <circle cx={x - 2} cy="2" r="1.2" fill="#fff" />
              </g>
            </g>
          ))}
        </g>
      </g>
      <path className="c-eyes-shut" d="M-19-1q6 5 12 0M7-1q6 5 12 0" {...line} strokeWidth="2.4" />
      <path className="c-eyes-glad" d="M-19 1q6-8 12 0M7 1q6-8 12 0" {...line} strokeWidth="2.6" />

      <ellipse cx="-22" cy="9" rx="5" ry="3" fill={PINK} opacity="0.55" />
      <ellipse cx="22" cy="9" rx="5" ry="3" fill={PINK} opacity="0.55" />
      <path d="M-3 7h6L0 10.5Z" fill="#e8607f" />
      <path className="c-mouth" d="M0 10.500q-1 4-5.5 2.5M0 10.500q1 4 5.5 2.5" {...line} strokeWidth="1.6" />
      <ellipse className="c-mouth-open" cx="0" cy="15" rx="4.5" ry="5.5" fill="#8c2f45" stroke={INK} strokeWidth="1.6" />
      <path d="M-25 7-39 4M-25 12-38 15M25 7 39 4M25 12 38 15" {...line} strokeWidth="1" opacity="0.6" />
    </g>
  );
}

const Collar = ({ d, x, y }: { d: string; x: number; y: number }) => (
  <>
    <path d={d} fill="none" stroke="#3b82f6" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx={x} cy={y} r="3.8" fill="#ffd34d" stroke={INK} strokeWidth="1.2" />
  </>
);

/** A striped tail: outline, fur, then the rings. */
const Tail = ({ d }: { d: string }) => (
  <g className="c-tail" fill="none" strokeLinecap="round">
    <path d={d} stroke={INK} strokeWidth="13" />
    <path d={d} stroke={FUR} strokeWidth="9.6" />
    <path d={d} stroke={SHADE} strokeWidth="9.6" strokeDasharray="4 9" />
  </g>
);

const Leg = ({ x, cls, far }: { x: number; cls: string; far?: boolean }) => (
  <g className={`c-leg ${cls}`} style={{ transformOrigin: `${x}px 72px` }}>
    <rect x={x - 5.5} y="66" width="11" height="28" rx="5.500" fill={far ? SHADE : FUR} stroke={INK} strokeWidth="1.8" />
    <path d={`M${x - 1} 93v-3M${x + 2.5} 93v-3`} {...line} strokeWidth="1" />
  </g>
);

export default function PetArt({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} viewBox="0 0 120 100" className="cat-art" data-pose="front" data-face="open" aria-hidden="true">
      <ellipse className="c-shadow" cx="60" cy="95" rx="34" ry="4" fill="#000" opacity="0.14" />

      {/* Facing you: sitting, washing, yawning, held. */}
      <g className="rig rig-front">
        <Tail d="M76 88C102 92 108 70 95 57" />
        <g className="c-breathe">
          <path d="M38 93C30 66 44 50 60 50S90 66 82 93Z" {...skin} />
          <path d="M49 63q11 8 22 0 1 20-11 27-12-7-11-27Z" fill={CHEST} />
          <path d="M37 74q7 1 10 5M36 83q7 0 9 3M83 74q-7 1-10 5M84 83q-7 0-9 3" fill="none" stroke={SHADE} strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="c-hind">
          {[45, 75].map((x) => (
            <ellipse key={x} cx={x} cy="92" rx="10" ry="6" {...skin} />
          ))}
        </g>
        {[52, 68].map((x, i) => (
          <g key={x} className={`c-paw ${i ? "c-paw-r" : "c-paw-l"}`} style={{ transformOrigin: `${x}px 76px` }}>
            <rect x={x - 6} y="73" width="12" height="21" rx="6" {...skin} />
            <path d={`M${x - 2} 93v-3M${x + 2} 93v-3`} {...line} strokeWidth="1" />
          </g>
        ))}
        <g transform="translate(60 40)">
          <g className="c-tilt">
            <Head />
          </g>
        </g>
        <Collar d="M43 60q17 10 34 0" x={60} y={66} />
        {/* Washing: one paw up to the mouth, in front of everything. */}
        <g className="c-lickpaw">
          <path d="M42 80Q36 66 49 57" fill="none" stroke={INK} strokeWidth="14" strokeLinecap="round" />
          <path d="M42 80Q36 66 49 57" fill="none" stroke={FUR} strokeWidth="10.500" strokeLinecap="round" />
        </g>
      </g>

      {/* In profile: walking, running, jumping, stalking, stretching. */}
      <g className="rig rig-side">
        <g className="c-rear">
          <Tail d="M31 70C10 68 8 46 20 34" />
        </g>
        <Leg x={42} cls="leg-b1" far />
        <Leg x={74} cls="leg-f1" far />
        <g className="c-body">
          <path d="M28 70C28 55 40 52 54 54S82 52 88 64 82 84 68 83 46 86 38 83 28 80 28 70Z" {...skin} />
          <path d="M50 82Q66 70 86 70Q82 83 68 82Z" fill={CHEST} />
          <path d="M43 55q3 8 0 13M53 55q3 8 0 14M63 55q3 7 0 12" fill="none" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
        </g>
        <Leg x={36} cls="leg-b2" />
        <Leg x={80} cls="leg-f2" />
        <g className="c-front">
          <g transform="translate(88 49) scale(0.84)">
            <g className="c-tilt">
              <Head />
            </g>
          </g>
          <Collar d="M74 63q8 9 21 7" x={83} y={71} />
        </g>
      </g>

      {/* Paws tucked under. */}
      <g className="rig rig-loaf">
        <Tail d="M90 87C110 84 104 68 92 70" />
        <g className="c-breathe">
          <path d="M22 93C18 66 38 56 60 56S102 66 98 93Z" {...skin} />
          <path d="M78 66q4 6 2 13M88 72q3 6 0 12M34 68q-3 6-2 12" fill="none" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
          <path d="M42 93q0-9 9-9t9 9q0-9 9-9t9 9Z" fill={CHEST} stroke={INK} strokeWidth="1.4" />
        </g>
        <g transform="translate(60 54)">
          <Head />
        </g>
      </g>

      {/* Curled up, chin down. */}
      <g className="rig rig-sleep">
        <g className="c-breathe">
          <path d="M20 93C14 66 40 54 66 57S108 72 100 93Z" {...skin} />
          <path d="M70 61q8 4 7 14M83 66q9 6 7 15" fill="none" stroke={SHADE} strokeWidth="4" strokeLinecap="round" />
        </g>
        <g transform="translate(45 70) rotate(-9) scale(0.9)">
          <Head />
        </g>
        <Tail d="M99 86C88 98 56 96 40 92" />
      </g>
    </svg>
  );
}

const toy = { className: "cat-toy", "aria-hidden": true } as const;

/** The things the cat plays with. Placed by the engine, never clickable. */
export function Toys() {
  return (
    <>
      <svg {...toy} data-toy="yarn" viewBox="0 0 32 32" width="30" height="30">
        <circle cx="16" cy="16" r="13" fill="#ec4899" stroke="#831843" strokeWidth="1.5" />
        <path d="M5 11q11 2 17 17M9 6q13 3 18 17M16 3q9 5 12 13M4 18q8 1 12 11M6 24q8-14 20-17" fill="none" stroke="#fbcfe8" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <svg {...toy} data-toy="fish" viewBox="0 0 36 22" width="34" height="21">
        <path d="M3 11C9 1 22 2 27 11 22 20 9 21 3 11ZM26 11l8-8v16Z" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="10" cy="9" r="1.8" fill="#0b1220" />
      </svg>
      <svg {...toy} data-toy="fly" viewBox="0 0 32 26" width="28" height="23">
        <g className="c-wings" fill="#a78bfa" stroke="#4c1d95" strokeWidth="1.2">
          <path d="M16 13C10-1 0 2 3 9s8 6 13 4C8 14 5 25 11 24s5-6 5-11Z" />
          <path d="M16 13C22-1 32 2 29 9s-8 6-13 4c8 1 11 12 5 11s-5-6-5-11Z" />
        </g>
        <path d="M16 8v13M16 9l-4-6M16 9l4-6" stroke="#4c1d95" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
      <svg {...toy} data-toy="mug" viewBox="0 0 28 26" width="26" height="24">
        <path d="M4 3h16v17q0 4-4 4H8q-4 0-4-4Z" fill="#14b8a6" stroke="#134e4a" strokeWidth="1.5" />
        <path d="M20 8c8-1 8 11 0 10" fill="none" stroke="#134e4a" strokeWidth="2.5" />
        <path d="M9 11q3-3 3 0 0-3 3 0-1 3-3 5-2-2-3-5Z" fill="#fff" />
      </svg>
      <span {...toy} data-toy="dot" />
    </>
  );
}
