// The rod behind the navbar photo: pops out, flicks, and drops a real hanging line (verlet rope).
import { CATCHES, newLine, type CatchId, type Line } from "@/components/cat/pond";
import { ART, BELLY } from "./catches";

const NS = "http://www.w3.org/2000/svg";
const N = 16;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

let bag: CatchId[] = [];
let last: CatchId | null = null;
/** Every catch once before any returns, and never the same twice running. */
function nextCatch(): CatchId {
  if (!bag.length) bag = [...CATCHES].sort(() => Math.random() - 0.5);
  if (bag[bag.length - 1] === last) bag.unshift(bag.pop()!);
  return (last = bag.pop()!);
}

export type Rod = { steer: (x: number, y: number) => void; reel: () => void; destroy: () => void };

export function castRod(anchor: HTMLElement, onDone: () => void, want?: CatchId): Rod {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const id = want ?? nextCatch();
  const line: Line = newLine(id);
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const small = vw < 640;
  const scale = small ? 1 : 1.3;

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "fish-layer");
  svg.setAttribute("aria-hidden", "true");
  svg.dataset.catch = id;
  // The mask hides whatever would be in front of the photo, so the rod comes from behind it.
  svg.innerHTML = `
    <mask id="fish-behind" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
      <rect width="100%" height="100%" fill="#fff"/><circle class="m" r="20" fill="#000"/>
    </mask>
    <g class="ink"></g>
    <g mask="url(#fish-behind)">
      <path class="rod-edge"/><path class="rod"/><path class="grip"/>
      <g class="reel"><circle r="6.5"/><path d="M-6 0H6M0-6V6"/><circle r="2"/></g>
      <g class="guides"><circle r="2.2"/><circle r="1.9"/><circle r="1.6"/></g>
    </g>
    <path class="line"/>
    <path class="hook" d="M0-7V2a4 4 0 0 1-8 0l2.500 1.500"/>
    <g class="catch"><g class="art">${ART[id]}</g></g>`;
  document.body.appendChild(svg);
  const $ = <E extends SVGElement>(s: string) => svg.querySelector<E>(s)!;
  const mask = $<SVGCircleElement>(".m");
  const rodPath = $(".rod"), rodEdge = $(".rod-edge"), grip = $(".grip"), reelEl = $(".reel"), rope = $(".line"), hook = $(".hook"), held = $(".catch"), ink = $(".ink");
  const guides = Array.from(svg.querySelectorAll(".guides circle"));
  const part = (s: string) => svg.querySelector<SVGElement>(s);
  const jaw = part(".f-jaw"), puff = part(".f-puff"), spikes = part(".f-spikes"), squish = part(".f-squish"), cork = part(".f-cork"), note = part(".f-note");

  const home = () => {
    const r = anchor.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 - 5 };
  };
  let h = home();
  const rest = () => ({ x: clamp(h.x + (small ? 120 : 190), 40, vw - 50), y: Math.max(170, vh - (small ? 215 : 225)) });
  let goal = rest();

  const pts = Array.from({ length: N }, () => ({ x: h.x, y: h.y, px: h.x, py: h.y }));
  let age = 0;
  let out = 0, outV = 0; // how far the rod is out, a springy 0..1
  let bend = 0, bendV = 0;
  let length = 0;
  let thrown = false;
  let reelAt = -1;
  let turn = 0, turnV = 0;
  let weight = 0;
  let spool = 0;
  let cueT = 0;
  let cue: Line["cue"] = null;
  let tip = { x: h.x, y: h.y };
  let frame = 0;
  let prev = 0;
  let dead = false;

  /** A burst of irregular blots with a few flung drops. */
  const splash = () => {
    for (let i = 0; i < 6; i++) {
      const cx = line.x - (i ? 20 + Math.random() * 90 : 40), cy = line.y + BELLY[id] + (i ? Math.random() * 120 - 20 : 40);
      const r = i ? 7 + Math.random() * 14 : 34;
      const around = Array.from({ length: 11 }, (_, k) => {
        const a = (k / 11) * Math.PI * 2, far = r * (k % 2 ? 0.7 : 1 + Math.random() * 0.55);
        return [cx + Math.cos(a) * far, cy + Math.sin(a) * far];
      });
      const mid = (k: number) => [(around[k][0] + around[(k + 1) % 11][0]) / 2, (around[k][1] + around[(k + 1) % 11][1]) / 2];
      const blot = document.createElementNS(NS, "path");
      const drip = `M${cx + r * 1.7} ${cy - r * 0.6}a${r * 0.18} ${r * 0.18} 0 1 0 0.1 0ZM${cx - r * 0.4} ${cy + r * 1.8}a${r * 0.12} ${r * 0.2} 0 1 0 0.1 0Z`;
      blot.setAttribute("d", `M${mid(10)}${around.map((p, k) => `Q${p} ${mid(k)}`).join("")}Z${drip}`);
      blot.style.animationDelay = `${i * 0.03}s`;
      ink.appendChild(blot);
      setTimeout(() => blot.remove(), 2600);
    }
  };

  const curve = () => {
    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < N - 1; i++) d += `Q${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} ${((pts[i].x + pts[i + 1].x) / 2).toFixed(1)} ${((pts[i].y + pts[i + 1].y) / 2).toFixed(1)}`;
    return `${d}L${pts[N - 1].x.toFixed(1)} ${pts[N - 1].y.toFixed(1)}`;
  };

  const drawRod = () => {
    // Held behind the photo, leaning back for the wind-up, then whipped forward.
    const wind = age < 0.16 ? 0 : age < 0.34 ? (age - 0.16) / 0.18 : age < 0.46 ? 1 - ((age - 0.34) / 0.12) * 2 : Math.min(0, -1 + (age - 0.46) * 4);
    const ang = -0.9 - wind * (wind > 0 ? 0.85 : -0.42);
    const len = (small ? 76 : 90) * out;
    const bx = h.x - 6, by = h.y + 10;
    const mx = bx + Math.cos(ang) * len * 0.62, my = by + Math.sin(ang) * len * 0.62;
    tip = { x: bx + Math.cos(ang) * len + bend * 0.45, y: by + Math.sin(ang) * len + bend * 0.55 };
    tip.y = Math.max(tip.y, 5);
    const at = (t: number) => ({ x: (1 - t) ** 2 * bx + 2 * (1 - t) * t * mx + t * t * tip.x, y: (1 - t) ** 2 * by + 2 * (1 - t) * t * my + t * t * tip.y });
    // Tapered: down one side and back up the other.
    const side = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ ...at(t), w: 3.4 - t * 2.5 }));
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    const d = `M${side.map((p) => `${p.x + nx * p.w} ${p.y + ny * p.w}`).join("L")}L${[...side].reverse().map((p) => `${p.x - nx * p.w} ${p.y - ny * p.w}`).join("L")}Z`;
    rodPath.setAttribute("d", d);
    rodEdge.setAttribute("d", d);
    const g0 = at(0.2), g1 = at(0.46);
    grip.setAttribute("d", `M${g0.x} ${g0.y}L${g1.x} ${g1.y}`);
    const rc = at(0.5);
    reelEl.setAttribute("transform", `translate(${rc.x - nx * -7} ${rc.y + ny * 7}) rotate(${spool}) scale(${out})`);
    [0.66, 0.84, 0.995].forEach((t, i) => {
      const p = at(t);
      guides[i].setAttribute("cx", String(p.x));
      guides[i].setAttribute("cy", String(p.y));
    });
    mask.setAttribute("cx", String(h.x));
    mask.setAttribute("cy", String(h.y));
    mask.setAttribute("r", String(h.r));
  };

  const drawCatch = (dt: number) => {
    const end = pts[N - 1], above = pts[N - 4];
    const hang = Math.atan2(end.x - above.x, end.y - above.y);
    turnV += ((-hang * 0.9 - turn) * 90 - turnV * 7) * dt;
    turn += turnV * dt;
    const c = line.carried;
    const shown = !line.eaten;
    held.style.display = shown ? "" : "none";
    if (c) {
      // Off the hook: the cat has it, mouth on its middle.
      held.setAttribute("transform", `translate(${c.x} ${c.y}) rotate(${c.turn}) scale(${c.flip * c.size * scale} ${c.size * scale}) translate(0 ${-BELLY[id]})`);
    } else held.setAttribute("transform", `translate(${end.x} ${end.y}) rotate(${(turn * 180) / Math.PI}) scale(${scale * clamp(out, 0, 1)})`);
    hook.setAttribute("transform", `translate(${end.x} ${end.y - 1}) rotate(${(turn * 180) / Math.PI})`);
    hook.style.display = thrown ? "" : "none";

    if (line.cue) {
      cue = line.cue;
      line.cue = null;
      cueT = 0;
      if (cue === "ink") splash();
    }
    cueT += dt;
    const pop = (k: number) => Math.max(0, Math.sin(clamp(k, 0, 1) * Math.PI));
    // The alligator chews the air on its own, and lunges when it means it.
    if (jaw) {
      const lunge = cue === "snap" && cueT < 0.9;
      const open = lunge ? (cueT < 0.2 ? 55 * (cueT / 0.2) : cueT < 0.45 ? 55 : cueT < 0.52 ? 55 * (1 - (cueT - 0.45) / 0.07) : 0) : still ? 22 : Math.max(0, Math.sin(age * 4.2)) ** 3 * 34;
      jaw.setAttribute("transform", `rotate(${open})`);
      $(".art").setAttribute("transform", lunge ? `translate(${-pop(cueT / 0.75) * 34} 0) scale(${1 + pop(cueT / 0.75) * 0.45})` : "");
    }
    if (puff && cue === "puff") {
      const k = cueT < 0.35 ? 1 + Math.sin(Math.min(cueT / 0.35, 1) * Math.PI * 0.75) * 0.75 : cueT < 2.2 ? 1.5 : Math.max(1, 1.5 - (cueT - 2.2));
      puff.style.transform = `scale(${k})`;
      spikes!.style.opacity = k > 1.08 ? "1" : "0";
    }
    if (squish && cue === "squeak") squish.style.transform = `scale(${1 + pop(cueT / 0.3) * 0.25}, ${1 - pop(cueT / 0.3) * 0.3})`;
    if (cork && cue === "pop") {
      const t = Math.min(cueT, 1);
      cork.setAttribute("transform", `translate(${t * 40} ${-t * 90 + t * t * 130}) rotate(${t * 500})`);
      cork.style.opacity = String(1 - t);
      note!.setAttribute("transform", `translate(${Math.min(t * 2, 1) * 22} ${-Math.min(t * 2, 1) * 26}) rotate(${Math.min(t * 2, 1) * 12})`);
    }
  };

  const tick = (time: number) => {
    const dt = prev ? Math.min((time - prev) / 1000, 0.033) : 0.016;
    prev = time;
    age += dt;
    h = home();
    if (line.reeling && reelAt < 0) reelAt = age;
    const reeling = reelAt >= 0;
    const t = age - reelAt;

    const rodWant = reeling && length < 14 ? 0 : 1;
    outV += ((rodWant - out) * 320 - outV * (rodWant ? 17 : 36)) * dt;
    out = Math.max(0, out + outV * dt);

    if (!thrown && age > 0.4) {
      thrown = true;
      const p = pts[N - 1];
      p.px = p.x - 7;
      p.py = p.y + 5; // flung out and up
    }
    const dist = Math.hypot(goal.x - tip.x, goal.y - tip.y);
    if (!thrown) length = 0;
    else if (!reeling) length += clamp((dist - length) * 7, -700, 620) * dt;
    else {
      // With a cat on it, the reel struggles.
      const pull = (180 + Math.min(t * 900, 900)) * (1 - line.weight * 0.72);
      length = Math.max(0, length - pull * dt);
      spool += pull * dt * 3;
    }
    if (thrown && !reeling && Math.abs(dist - length) > 8) spool -= (dist - length) * dt * 6;

    weight += (line.weight - weight) * Math.min(1, dt * 9); // let go of gently, or the line whips
    const seg = (length * (1 + weight * 0.06)) / (N - 1);
    for (let i = 1; i < N; i++) {
      const p = pts[i];
      const vx = (p.x - p.px) * 0.985, vy = (p.y - p.py) * 0.985;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + (1700 + line.weight * 900) * dt * dt;
    }
    const end = pts[N - 1];
    if (thrown && !reeling) {
      // A gentle pull towards the spot: a swing, not a slide.
      end.x += (goal.x - end.x) * (line.weight ? 0.3 : 1) * dt * dt * 34;
      end.y += (goal.y - end.y) * dt * dt * 10;
    }
    if (line.kick) {
      end.px -= line.kick.x * dt;
      end.py -= line.kick.y * dt;
      line.kick = null;
    }
    for (let k = 0; k < 18; k++) {
      pts[0].x = tip.x;
      pts[0].y = tip.y;
      for (let i = 1; i < N; i++) {
        const a = pts[i - 1], b = pts[i];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const off = (d - seg) / d;
        // The catch is heavier than the line.
        const wa = i === 1 ? 0 : 1, wb = i === N - 1 ? 0.3 : 1;
        a.x += (dx * off * wa) / (wa + wb);
        a.y += (dy * off * wa) / (wa + wb);
        b.x -= (dx * off * wb) / (wa + wb);
        b.y -= (dy * off * wb) / (wa + wb);
      }
    }
    end.x = clamp(end.x, 14, vw - 14);
    end.y = Math.min(end.y, vh - 40);
    if (!thrown) for (const p of pts) { p.x = p.px = tip.x; p.y = p.py = tip.y; }

    const load = thrown ? (length > 30 ? 7 : 0) + line.weight * 30 + (reeling ? 8 : 0) + clamp((end.y - end.py) * 2, -8, 12) : 0;
    bendV += ((load - bend) * 260 - bendV * 11) * dt;
    bend += bendV * dt;

    drawRod();
    rope.setAttribute("d", thrown ? curve() : "");
    drawCatch(dt);
    line.x = end.x;
    line.y = end.y;

    if (reeling && ((out < 0.04 && t > 0.2) || t > 6) && (!line.carried || t > 6)) return destroy();
    frame = requestAnimationFrame(tick);
  };

  function destroy() {
    if (dead) return;
    dead = true;
    line.done = line.reeling = true;
    cancelAnimationFrame(frame);
    svg.remove();
    onDone();
  }

  if (still) {
    // One picture, no movement: rod out, line down, catch hanging.
    age = 2;
    out = 1;
    thrown = true;
    drawRod();
    goal = { x: clamp(tip.x + 26, 30, vw - 30), y: Math.min(vh - 130, h.y + 200) };
    pts.forEach((p, i) => {
      p.x = tip.x + (goal.x - tip.x) * (i / (N - 1)) ** 2;
      p.y = tip.y + (goal.y - tip.y) * (i / (N - 1));
    });
    rope.setAttribute("d", curve());
    drawCatch(0);
    return { steer: () => {}, reel: destroy, destroy };
  }

  frame = requestAnimationFrame(tick);
  window.dispatchEvent(new CustomEvent("cat:fish", { detail: line }));
  return {
    steer(x, y) {
      goal = { x: clamp(x, 30, vw - 30), y: clamp(y, 140, vh - 90) };
    },
    reel: () => {
      line.reeling = true;
    },
    destroy,
  };
}
