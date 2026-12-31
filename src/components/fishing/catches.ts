// What comes up on the line, drawn here. Each hangs from (0,0), its mouth or neck on the hook.
import type { CatchId } from "@/components/cat/pond";

const s = (stroke: string, w = 1.6) => `stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const eye = (x: number, y: number, r = 3.2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${s("#14202b", 1)}/><circle cx="${x + 0.5}" cy="${y - 0.3}" r="${r * 0.55}" fill="#14202b"/><circle cx="${x + 1.1}" cy="${y - 1.1}" r="${r * 0.22}" fill="#fff"/>`;

/** A fish hanging by the mouth: nose up, tail down. */
const fish = (len: number, wide: number, body: string, belly: string, ink: string, extra = "") => `
  <g class="f-tail" style="transform-origin:0 ${len - 3}px">
    <path d="M0 ${len - 5}C${-wide * 0.3} ${len + 2} ${-wide * 0.9} ${len + 6} ${-wide * 0.75} ${len + 14}Q0 ${len + 6} ${wide * 0.75} ${len + 14}C${wide * 0.9} ${len + 6} ${wide * 0.3} ${len + 2} 0 ${len - 5}Z" fill="${body}" ${s(ink)}/>
  </g>
  <path d="M${-wide + 3} ${len * 0.42}q-9 3-8 13 7-2 10-6ZM${wide - 3} ${len * 0.42}q9 3 8 13-7-2-10-6Z" fill="${body}" ${s(ink, 1.3)}/>
  <path d="M0 0C${wide * 0.8} 1 ${wide * 1.25} ${len * 0.35} ${wide * 0.8} ${len * 0.62}Q${wide * 0.4} ${len * 0.92} 0 ${len}Q${-wide * 0.4} ${len * 0.92} ${-wide * 0.8} ${len * 0.62}C${-wide * 1.25} ${len * 0.35} ${-wide * 0.8} 1 0 0Z" fill="${body}" ${s(ink, 1.8)}/>
  <path d="M${wide * 0.15} 6C${wide * 0.85} ${len * 0.3} ${wide * 0.7} ${len * 0.66} 0 ${len - 5}Q${wide * 0.15} ${len * 0.5} ${wide * 0.15} 6Z" fill="${belly}"/>
  <path d="M${-wide * 0.82} ${len * 0.3}q${wide * 0.8} ${len * 0.12} ${wide * 1.2} -1" fill="none" ${s(ink, 1.1)} opacity=".6"/>
  <path d="M${-wide * 0.62} ${len * 0.52}q5 4 10 0m-6 9q5 4 10 0m-13 8q5 4 10 0" fill="none" ${s(ink, 1)} opacity=".35"/>
  ${extra}
  ${eye(-wide * 0.42, len * 0.17, Math.max(2.4, wide * 0.2))}`;

const spikes = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  const p = (r: number, d = 0) => `${(Math.cos(a + d) * r).toFixed(1)} ${(24 + Math.sin(a + d) * r).toFixed(1)}`;
  return `M${p(19, -0.13)}L${p(28)}L${p(19, 0.13)}Z`;
}).join("");

export const ART: Record<CatchId, string> = {
  minnow: fish(30, 8, "#7fc4ee", "#e8f6ff", "#1f5578"),
  chonk: fish(52, 27, "#2fb8a0", "#d6fbe9", "#0f4d45", `<path d="M-8 9q5 4 11 0" fill="none" ${s("#0f4d45", 1.5)}/><ellipse cx="-17" cy="17" rx="4" ry="2.5" fill="#ff8fa6" opacity=".7"/>`),
  golden: fish(44, 15, "#ffcb2e", "#fff3b0", "#8a5a00", `<path d="M-5 4-9-6-3-2 0-9 3-2 9-6 5 4Z" fill="#ffe36b" ${s("#8a5a00", 1.2)}/><g class="f-glint" fill="#fff"><path d="M-25 12l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><path d="M23 34l1.500 4.500 4.500 1.500-4.500 1.500-1.500 4.500-1.500-4.500-4.500-1.500 4.500-1.500Z"/><path d="M19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></g>`),
  puffer: `
    <g class="f-puff" style="transform-origin:0 24px">
      <path class="f-spikes" d="${spikes}" fill="#8a6a1f" ${s("#4a3808", 1)} opacity="0" style="transform-origin:0 24px"/>
      <path class="f-tail" d="M0 40l-11 13q11-4 22 0Z" fill="#e0b13a" ${s("#4a3808")} style="transform-origin:0 40px"/>
      <circle cy="24" r="21" fill="#f2cb52" ${s("#4a3808", 1.8)}/>
      <path d="M-18 33q18 18 36 0-6 14-18 12t-18-12Z" fill="#fff6d8"/>
      <g fill="#9c7a22" opacity=".7"><circle cx="9" cy="14" r="2.4"/><circle cx="13" cy="24" r="1.7"/><circle cx="3" cy="9" r="1.5"/><circle cx="-13" cy="29" r="1.5"/></g>
      <path d="M19 26q10 1 9 10-7 0-10-5ZM-19 26q-10 1-9 10 7 0 10-5Z" fill="#e0b13a" ${s("#4a3808", 1.3)}/>
      ${eye(-9, 19, 5)}${eye(9, 19, 5)}
      <ellipse cy="6" rx="4" ry="4.5" fill="#d9788a" ${s("#4a3808", 1.3)}/>
    </g>`,
  gator: `
    <g class="f-tail" style="transform-origin:0 62px"><path d="M-9 60Q-12 92 8 104Q22 112 28 100Q14 103 9 90Q6 76 10 60Z" fill="#4e9a45" ${s("#1d3f1c", 1.8)}/><path d="M-9 70l-7 4 7 4M-7 84l-7 5 9 3" fill="#2f6e2c" ${s("#1d3f1c", 1.2)}/></g>
    <path d="M-15 46q-16 2-17 14l6-3 1 6 4-6 6 1M15 46q16 2 17 14l-6-3-1 6-4-6-6 1" fill="#5cab50" ${s("#1d3f1c", 1.5)}/>
    <path d="M-14 26Q-22 52-11 68Q0 76 11 68Q22 52 14 26Z" fill="#5cab50" ${s("#1d3f1c", 1.8)}/>
    <path d="M-8 38Q-12 56-5 66h10q7-10 3-28Z" fill="#d9e8a0"/>
    <path d="M-9 46h18M-10 53h20M-9 60h18" ${s("#8fa85a", 1.2)} fill="none"/>
    <path d="M-3-2Q-9-2-9 6L-15 26Q0 36 15 26L9 6Q9-2 3-2Z" fill="#5cab50" ${s("#1d3f1c", 1.8)} transform="translate(-3 0)"/>
    <g class="f-jaw" style="transform-origin:8px 27px">
      <path d="M7 27Q10 12 9 2Q16-3 18 4Q22 18 17 29Z" fill="#7cc06a" ${s("#1d3f1c", 1.8)}/>
      <path d="M9 6l-4 2 4 2-4 3 4 2-3 3 4 2-3 3" fill="#fff" ${s("#1d3f1c", 0.9)}/>
    </g>
    <path d="M-10 4l4 2-4 2 4 3-4 2 4 3-4 2 4 3" fill="#fff" ${s("#1d3f1c", 0.9)} transform="translate(7 0)"/>
    <circle cx="-10" cy="26" r="7" fill="#5cab50" ${s("#1d3f1c", 1.6)}/><circle cx="6" cy="31" r="6.500" fill="#5cab50" ${s("#1d3f1c", 1.6)}/>
    <circle cx="-10" cy="26" r="4.200" fill="#ffe14d"/><path d="M-10 22.500v7" ${s("#111", 2)}/><circle cx="6" cy="31" r="4" fill="#ffe14d"/><path d="M6 27.500v7" ${s("#111", 2)}/>
    <path d="M-16 20l11 3M12 26l-10 4" ${s("#1d3f1c", 2.4)}/>
    <g fill="#2f6e2c"><circle cx="-6" cy="13" r="1.6"/><circle cx="-7" cy="39" r="2"/><circle cx="10" cy="43" r="2"/></g>`,
  octopus: `
    <g class="f-arms" fill="none" stroke-linecap="round">
      ${[[-16, -34, 52, -22, 68], [-9, -18, 66, -3, 76], [3, 4, 62, -6, 78], [11, 20, 64, 8, 74], [17, 36, 50, 24, 68]]
        .map(([a, b, c, d, e], i) => `<g class="f-arm" style="transform-origin:${a}px 34px;animation-delay:${-i * 0.23}s"><path d="M${a} 34Q${b} ${c} ${d} ${e}" stroke="#5b1f66" stroke-width="10"/><path d="M${a} 34Q${b} ${c} ${d} ${e}" stroke="#b259c4" stroke-width="7"/><path d="M${a} 38Q${b} ${c} ${d} ${e}" stroke="#f0b7ea" stroke-width="2" stroke-dasharray="0.1 6"/></g>`)
        .join("")}
    </g>
    <path d="M0-2C18-2 24 12 23 24Q22 40 0 40T-23 24C-24 12-18-2 0-2Z" fill="#b259c4" ${s("#5b1f66", 1.8)}/>
    <ellipse cx="-11" cy="8" rx="5" ry="3" fill="#e2a3ea" transform="rotate(-35 -11 8)"/>
    ${eye(-8, 25, 5.5)}${eye(8, 25, 5.5)}
    <path d="M-4 34q4 3 8 0" fill="none" ${s("#5b1f66", 1.6)}/>`,
  boot: `
    <path d="M0 0q-9 0-8 9" fill="none" ${s("#d8c8a8", 1.6)}/>
    <path d="M-15 8h24l1 28q18 2 23 12 3 8-2 12h-45q-4-2-3-9Z" fill="#8a5a36" ${s("#3d2412", 2)}/>
    <path d="M-17 58h49v6q-24 4-49 0Z" fill="#4b3020" ${s("#3d2412", 1.6)}/>
    <path d="M-15 8q12 6 24 0-12-5-24 0Z" fill="#3d2412"/>
    <path d="M8 16l-9 3m9 5-9 3m10 5-9 3" ${s("#f0e2c0", 2)} fill="none"/>
    <path d="M-12 40l9 2-2 9-9-2Z" fill="#a9764a" ${s("#3d2412", 1)}/><path d="M22 62q5-7 1-12" fill="none" ${s("#3d2412", 1.2)}/>
    <path class="f-drip" d="M-10 67q3 5 0 7t0-7Z" fill="#7fd0f5"/>
    <path d="M-16 14q-7 4-4 12 6-1 6-8" fill="#4e9a45" ${s("#2f6e2c", 1)}/>`,
  duck: `
    <g class="f-squish" style="transform-origin:0 36px">
      <path d="M-22 30Q-28 56 2 56Q28 56 30 34L18 37Q10 26-4 28Q-16 24-22 30Z" fill="#ffd93b" ${s("#8a6200", 1.8)}/>
      <circle cx="-3" cy="15" r="15" fill="#ffd93b" ${s("#8a6200", 1.8)}/>
      <path d="M-16 16q-13 1-12 7 8 4 16-1Z" fill="#ff8a2a" ${s("#9a4200", 1.4)}/>
      <path d="M-2 38q12-6 22 3-10 12-22-3Z" fill="#ffc414" ${s("#8a6200", 1.3)}/>
      ${eye(-8, 11, 3.6)}<ellipse cx="5" cy="7" rx="4" ry="2.4" fill="#fff6b8" transform="rotate(30 5 7)"/>
    </g>`,
  bottle: `
    <g class="f-cork"><path d="M-5-3h10l-1 9h-8Z" fill="#c79256" ${s("#6b4a26", 1.3)}/></g>
    <path d="M-6 5h12v11q12 6 12 18v24q0 6-6 6h-24q-6 0-6-6v-24q0-12 12-18Z" fill="#9fe3d6" fill-opacity=".55" ${s("#1d6b62", 1.8)}/>
    <g class="f-note"><path d="M-9 30l15-4 6 24-15 4Z" fill="#fff4cf" ${s("#a8863a", 1.2)}/><path d="M-5 35l9-2m-7 8 9-2m-7 8 6-1.500" ${s("#a8863a", 1)} fill="none"/><path d="M-8 41l17-5" ${s("#d0453a", 2.2)}/></g>
    <path d="M-12 30q-2 14 0 26" fill="none" ${s("#fff", 2.6)} opacity=".8"/>`,
};

/** How far below the hook the middle of each one is. */
export const BELLY: Record<CatchId, number> = { minnow: 18, chonk: 30, puffer: 26, golden: 24, gator: 36, octopus: 30, boot: 40, duck: 32, bottle: 36 };
