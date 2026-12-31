// The skeleton. One side-on rig serves every pose: spine, two-bone IK legs, a sprung tail and a head
// that can turn towards the viewer. Poses are plain numbers, so any two of them blend.
// Units are the SVG's own: the ground is y = 0, the cat faces +x before mirroring.

export type Act =
  | "sit" | "stand" | "move" | "stalk" | "crouch" | "air" | "loaf" | "sleep" | "stretch" | "groom" | "yawn"
  | "held" | "hang" | "swat" | "scratch" | "knead" | "eat" | "five" | "belly";

export type Pose = {
  hx: number; hy: number; sx: number; sy: number; arch: number;
  nx: number; ny: number; hr: number; yaw: number;
  f0x: number; f0y: number; f1x: number; f1y: number; b0x: number; b0y: number; b1x: number; b1y: number;
  kx: number; ky: number; // hock, relative to the hind paw
  tb: number; tc: number; ta: number; tf: number;
  eye: number; mouth: number; ear: number;
};

export type Frame = {
  act: Act;
  t: number; // seconds in this act
  now: number;
  dt: number;
  speed: number; // units per second along the ground
  vy: number; // units per second, down is positive
  face: number; // -1 .. 1, passes through 0 while turning
  lookX: number; lookY: number; // -1 .. 1 in screen space
  happy: boolean;
  calm: boolean;
  mood?: Mood | null;
};

/** A face or manner laid over whatever the body is doing. */
export type Mood = { eyes?: "beg" | "void" | "shades"; tilt?: number; mouth?: number };

const SIT: Pose = {
  hx: -13, hy: -15, sx: 6, sy: -34, arch: 3, nx: 12, ny: -55, hr: 0, yaw: 0.15,
  f0x: 18, f0y: 0, f1x: 11, f1y: 0, b0x: 0, b0y: 0, b1x: -5, b1y: 0, kx: -13, ky: -3,
  tb: 2.75, tc: 0.17, ta: 0.07, tf: 1.6, eye: 1, mouth: 0, ear: 0,
};
const STAND: Pose = {
  hx: -18, hy: -31, sx: 13, sy: -32, arch: 1, nx: 29, ny: -48, hr: 0, yaw: 0.55,
  f0x: 17, f0y: 0, f1x: 11, f1y: 0, b0x: -16, b0y: 0, b1x: -23, b1y: 0, kx: -5, ky: -10,
  tb: 3.85, tc: 0.17, ta: 0.09, tf: 2.2, eye: 1, mouth: 0, ear: 0,
};
const CROUCH: Partial<Pose> = {
  hy: -20, sy: -18, nx: 30, ny: -26, f0x: 27, f1x: 21, b0x: -13, b1x: -19, kx: -9, ky: -5,
  tb: 3.25, tc: 0.03, ta: 0.22, tf: 7, ear: -0.1, yaw: 0.5,
};
const POSES: Record<Act, Partial<Pose>> = {
  sit: SIT,
  stand: {},
  move: {},
  stalk: { ...CROUCH, ta: 0.12, tf: 3 },
  crouch: CROUCH,
  air: { tb: 3.3, tc: -0.02, ta: 0.04 },
  loaf: { hx: -14, hy: -17, sx: 9, sy: -19, arch: 6, nx: 21, ny: -33, yaw: 0.15, f0x: 17, f0y: -3, f1x: 13, f1y: -3, b0x: -3, b1x: -8, kx: -12, ky: -2, tb: 2.9, tc: -0.04, ta: 0.04, tf: 1 },
  sleep: { hx: -12, hy: -14, sx: 8, sy: -13, arch: 10, nx: 18, ny: -15, hr: 0.28, yaw: 0.2, f0x: 22, f0y: -2, f1x: 14, f1y: -2, b0x: 2, b1x: -4, kx: -12, ky: -2, tb: 2.5, tc: -0.36, ta: 0.015, tf: 0.8, eye: 0, ear: 0.15 },
  stretch: { hx: -17, hy: -37, sx: 12, sy: -13, arch: -3, nx: 30, ny: -20, hr: -0.15, yaw: 0.5, f0x: 45, f1x: 39, b0x: -18, b1x: -24, tb: 4.4, tc: 0.1, eye: 0.1 },
  groom: { ...SIT, nx: 15, ny: -45, hr: 0.35, f0x: 19, f0y: -30, eye: 0, yaw: 0.3 },
  yawn: { ...SIT, hr: -0.25, ny: -57, mouth: 1, eye: 0, ear: 0.4 },
  held: { hx: -3, hy: -30, sx: 3, sy: -58, arch: -2, nx: 6, ny: -74, yaw: 0, f0x: 14, f0y: -34, f1x: -2, f1y: -34, b0x: 6, b0y: -4, b1x: -8, b1y: -4, kx: -3, ky: -10, tb: 1.75, tc: -0.04, ta: 0.2, tf: 3, ear: 0.4 },
  hang: { hx: -5, hy: -26, sx: 3, sy: -54, arch: -2, nx: 9, ny: -68, hr: -0.15, yaw: 0.25, f0x: 27, f0y: -80, f1x: 19, f1y: -84, b0x: 2, b0y: -2, b1x: -12, b1y: -2, kx: -3, ky: -10, tb: 1.8, tc: -0.05, ta: 0.2, tf: 4, ear: 0.3 },
  swat: { ...SIT, hy: -17, f0x: 33, f0y: -30, yaw: 0.45, nx: 17, ny: -52, ta: 0.2, tf: 5 },
  scratch: { hx: -8, hy: -24, sx: 8, sy: -48, nx: 7, ny: -66, yaw: 0.35, f0x: 24, f0y: -58, f1x: 22, f1y: -48, b0x: -3, b1x: -11, kx: -9, ky: -6, tb: 3.1, tc: 0.14 },
  knead: { hy: -30, sy: -26, ny: -42, yaw: 0.25, eye: 0.15, tb: 4.1 },
  eat: { hx: -17, hy: -29, sx: 11, sy: -23, nx: 30, ny: -20, hr: 0.45, yaw: 0.45, f0x: 18, f1x: 12, eye: 0.15, tb: 3.3, tc: 0.08 },
  five: { ...SIT, f0x: 30, f0y: -44, yaw: 0.1 },
  belly: { hx: -16, hy: -13, sx: 8, sy: -14, arch: -2, nx: 26, ny: -20, hr: -0.7, yaw: 0, f0x: 22, f0y: -34, f1x: 8, f1y: -32, b0x: -10, b0y: -34, b1x: -26, b1y: -30, kx: -6, ky: 8, tb: 3.05, tc: 0.03, ta: 0.3, tf: 3, eye: 0.15 },
};

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/* Gaits: when each foot lands within the cycle (order: fore near, fore far, hind near, hind far). */
const WALK = { at: [0.25, 0.75, 0, 0.5], duty: 0.64, stride: 22, lift: 6 }; // lateral sequence
const TROT = { at: [0.5, 0, 0, 0.5], duty: 0.46, stride: 27, lift: 9 }; // diagonal pairs
const GALLOP = { at: [0.56, 0.45, 0, 0.1], duty: 0.3, stride: 34, lift: 13 };
export const gaitFor = (speed: number) => (speed < 105 ? WALK : speed < 250 ? TROT : GALLOP);

function move(p: Pose, f: Frame, phase: number, stalking: boolean) {
  const g = stalking ? { ...WALK, duty: 0.75, lift: 4, stride: 18 } : gaitFor(f.speed);
  const gallop = g === GALLOP;
  const keys = [["f0x", "f0y"], ["f1x", "f1y"], ["b0x", "b0y"], ["b1x", "b1y"]] as const;
  keys.forEach(([kx, ky], i) => {
    const u = (((phase - g.at[i]) % 1) + 1) % 1;
    const home = i < 2 ? p.sx + 3 - i * 2 : p.hx + 3 - (i - 2) * 2;
    if (u < g.duty) {
      // Planted: travels back exactly as fast as the body travels forward.
      p[kx] = home + g.stride / 2 - g.stride * (u / g.duty);
      p[ky] = 0;
    } else {
      const v = (u - g.duty) / (1 - g.duty);
      p[kx] = home - g.stride / 2 + g.stride * (v * v * (3 - 2 * v));
      p[ky] = -Math.sin(Math.PI * v) * g.lift;
    }
  });
  const c = phase * Math.PI * 2;
  if (gallop) {
    const flex = Math.sin(c + 0.5); // gathers and extends the back
    p.arch = 2 + flex * 7;
    p.hx += flex * 3; p.sx -= flex * 3;
    p.hy += -2 + Math.sin(c) * 5;
    p.sy += -2 - Math.sin(c) * 5;
    p.ny += Math.sin(c - 1) * 2.5; p.nx += 4; p.ear = 0.35;
    p.tb = 3.25 + Math.sin(c - 1) * 0.3; p.tc = 0.04;
  } else if (!stalking) {
    p.hy += Math.sin(c * 2) * 1.3;
    p.sy += Math.sin(c * 2 + 1.6) * 1.3;
    p.ny += Math.sin(c * 2 + 2.6) * 0.8;
    p.nx += Math.sin(c * 2) * 0.6;
    p.hr += Math.sin(c * 2 + 1) * 0.025;
  }
}

const capsule = (ax: number, ay: number, ar: number, bx: number, by: number, br: number) => {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01;
  const base = Math.atan2(dy, dx), spread = Math.acos(clamp((ar - br) / d, -1, 1));
  const at = (x: number, y: number, r: number, a: number) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  const big = (a: number) => (a > Math.PI ? 1 : 0);
  return `M${at(ax, ay, ar, base + spread)}A${ar} ${ar} 0 ${big(2 * Math.PI - 2 * spread)} 1 ${at(ax, ay, ar, base - spread)}L${at(bx, by, br, base - spread)}A${br} ${br} 0 ${big(2 * spread)} 1 ${at(bx, by, br, base + spread)}Z`;
};

/** Middle joint of a two-bone limb. bend: +1 or -1 picks the side. */
const joint = (ax: number, ay: number, bx: number, by: number, l1: number, l2: number, bend: number) => {
  const d = clamp(Math.hypot(bx - ax, by - ay), Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.1);
  const a = Math.atan2(by - ay, bx - ax) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1];
};

const TAIL = 10;

export function createRig(svg: SVGSVGElement) {
  const all = (name: string) => Array.from(svg.querySelectorAll<SVGElement>(`[data-r="${name}"]`));
  const parts = Object.fromEntries(
    ["all", "shank", "leg0", "leg1", "leg2", "leg3", "body", "tail", "rings", "chest", "stripes", "haunch", "head", "face", "earL", "earR", "eyes", "lids", "glad", "pupilL", "pupilR", "mouth", "smile", "muzzle", "beg", "void", "shades", "collar", "bell", "shadow"].map((n) => [n, all(n)])
  );
  const set = (name: string, attr: string, value: string) => {
    for (const el of parts[name]) if (el.getAttribute(attr) !== value) el.setAttribute(attr, value);
  };

  let pose: Pose = { ...STAND, ...SIT };
  let from: Pose = pose;
  let act: Act = "sit";
  let blend = 1;
  let blendTime = 0.26;
  let phase = 0;
  const angle = Array.from({ length: TAIL }, (_, i) => SIT.tb + SIT.tc * i);
  const spin = Array<number>(TAIL).fill(0);
  let lastSpeed = 0;
  let lastVy = 0;
  let dip = 0, dipV = 0; // landing squash, a damped spring
  let blinkAt = 2, blinkUntil = 0;
  let twitchAt = 4, twitch = 0, twitchSide = 0;
  let roll = 0;

  return {
    land(force: number) {
      dipV += clamp(force, 0, 700) * 0.16;
    },
    twitchEar() {
      twitch = 1;
      twitchSide = Math.random() < 0.5 ? 0 : 1;
    },
    draw(f: Frame) {
      if (f.act !== act) {
        from = { ...pose };
        blend = 0;
        blendTime = f.act === "air" ? 0.12 : f.act === "sleep" || f.act === "loaf" ? 0.7 : f.act === "move" ? 0.2 : 0.3;
        act = f.act;
      }
      const p: Pose = { ...STAND, ...POSES[act] };
      if (act === "move" || act === "stalk") {
        const g = gaitFor(f.speed);
        phase += (f.speed * f.dt * (act === "stalk" ? 0.75 / 18 : g.duty / g.stride)) % 1;
        move(p, f, phase, act === "stalk");
      }
      const s = Math.sin;
      if (act === "crouch") {
        // The wiggle before a pounce.
        const w = s(f.t * 17) * Math.min(f.t * 2.5, 1);
        p.hx += w * 2.6; p.hy += Math.abs(w) * -2;
        p.b0y = w > 0.5 ? -2 : 0; p.b1y = w < -0.5 ? -2 : 0;
      }
      if (act === "air") {
        const k = clamp(f.vy / 420, -1, 1); // -1 rising, +1 falling
        const up = Math.max(-k, 0), down = Math.max(k, 0), tuck = 1 - Math.abs(k);
        p.hy = -32; p.sy = -34; p.arch = 1 + tuck * 7;
        p.sx += up * 4 + down * 2;
        p.f0x = p.sx + 8 + up * 15 + down * 9; p.f0y = -12 - up * 20 - down * -8;
        p.f1x = p.f0x - 6; p.f1y = p.f0y + 3;
        p.b0x = p.hx - up * 22 + tuck * 7 + down * 1; p.b0y = -4 - tuck * 12;
        p.b1x = p.b0x - 5; p.b1y = p.b0y + 2;
        p.nx += 3; p.ny += k * 4; p.hr = k * 0.18; p.ear = 0.3;
        p.tb = 3.3 - k * 0.5;
      }
      if (act === "hang") {
        p.b0x += s(f.t * 9) * 6; p.b1x -= s(f.t * 9 + 1) * 6;
        p.b0y += s(f.t * 9 + 1.5) * 3;
      }
      if (act === "held") {
        p.f0x += s(f.t * 5) * 3; p.f1x -= s(f.t * 5 + 1) * 3;
        p.b0x += s(f.t * 4) * 4; p.b1x += s(f.t * 4 + 2) * 4;
      }
      if (act === "groom") {
        const lick = s(f.t * 8);
        p.ny += lick * 2.4; p.hr += lick * 0.08; p.f0y -= lick * 1.5;
        p.mouth = lick > 0.4 ? 0.25 : 0;
      }
      if (act === "swat") {
        const k = (f.t * 2.6) % 1;
        const hit = k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
        p.f0x = 16 + hit * 25; p.f0y = -14 - s(hit * Math.PI * 0.7) * 26;
      }
      if (act === "scratch") {
        const k = s(f.t * 9);
        p.f0y += k * 9; p.f1y -= k * 9; p.sy += Math.abs(k) * 2;
      }
      if (act === "knead") {
        const k = s(f.t * 5);
        p.f0y = -Math.max(k, 0) * 7; p.f1y = -Math.max(-k, 0) * 7; p.sy += k * 0.8;
      }
      if (act === "eat") {
        const k = s(f.t * 9);
        p.ny += k * 2; p.mouth = k > 0 ? 0.3 : 0;
      }
      if (act === "yawn") p.mouth = clamp(s(clamp(f.t / 1.4, 0, 1) * Math.PI) * 1.4, 0, 1);
      if (act === "five") p.f0y += s(f.t * 6) * 2;
      if (act === "belly") { p.f0x += s(f.t * 4) * 4; p.b0x += s(f.t * 3) * 3; }

      // Eyes and head follow whatever has the cat's attention.
      if (act !== "sleep" && act !== "groom" && act !== "eat" && !f.calm) {
        const ahead = f.lookX * (f.face < 0 ? -1 : 1);
        p.hr += clamp(f.lookY, -1, 1) * 0.12;
        p.nx += ahead * 1.6;
        p.ny += f.lookY * 2;
        p.yaw = clamp(p.yaw + ahead * 0.25, -0.2, 0.8);
      }

      p.hr += f.mood?.tilt ?? 0;
      if (f.mood?.mouth) p.mouth = f.mood.mouth;

      blend = Math.min(1, blend + f.dt / blendTime);
      if (blend < 1) {
        const k = blend * blend * (3 - 2 * blend);
        for (const key of Object.keys(p) as (keyof Pose)[]) p[key] = mix(from[key], p[key], k);
      }
      pose = p;

      // Breathing and the landing spring sit on top, so they never fight the blend.
      dipV += (-dip * 260 - dipV * 17) * f.dt;
      dip += dipV * f.dt;
      const breath = f.calm ? 0 : s(f.now * (act === "sleep" ? 1.9 : act === "move" ? 0 : 2.9)) * (act === "sleep" ? 1.1 : 0.6);
      const down = dip;
      const hx = p.hx, hy = p.hy + down, sx = p.sx, sy = p.sy + down - breath;
      const mx = (hx + sx) / 2, my = (hy + sy) / 2 - p.arch - breath;
      const nx = p.nx, ny = p.ny + down * 1.3 - breath * 0.6;

      const turn = f.face >= 0 ? 1 : -1;
      const fs = turn * mix(0.45, 1, Math.abs(f.face));
      set("all", "transform", `scale(${fs.toFixed(3)} 1)`);

      // Legs.
      const fore = (px: number, py: number, ox: number) => {
        const ax = sx + ox + 2, ay = sy + 3;
        const lift = clamp(-py / 9, 0, 1);
        const wx = px - 1.5 - lift * 2, wy = py - 5.5;
        const [ex, ey] = joint(ax, ay, wx, wy, 16, 15, 1);
        const low = capsule(ex, ey, 4.6, wx, wy, 4) + capsule(wx, wy, 4, px + 1.5, py - 3.6 + lift * 2, 4.4);
        return [capsule(ax, ay, 8, ex, ey, 5) + low, low];
      };
      const hind = (px: number, py: number, ox: number) => {
        const ax = hx + ox + 1, ay = hy + 2;
        const lift = clamp(-py / 9, 0, 1);
        const cx = px + p.kx + lift * 3, cy = py + p.ky - lift * 1.5 - 1;
        const [ex, ey] = joint(ax, ay, cx, cy, 16, 15, -1);
        return capsule(ax, ay, 11.5, ex, ey, 6) + capsule(ex, ey, 6, cx, cy, 3.8) + capsule(cx, cy, 3.8, px, py - 3.6, 4) + capsule(px - 1, py - 3.6, 4, px + 2.5, py - 3.4, 3.8);
      };
      const [near, shank] = fore(p.f0x, p.f0y, 0);
      set("leg0", "d", near);
      set("shank", "d", shank);
      set("leg1", "d", fore(p.f1x, p.f1y, -3)[0]);
      set("leg2", "d", hind(p.b0x, p.b0y, 0));
      set("leg3", "d", hind(p.b1x, p.b1y, -3));

      // Body and neck.
      set("body", "d", capsule(hx, hy, 14.5, mx, my, 13.5) + capsule(mx, my, 13.5, sx, sy, 14) + capsule(sx, sy, 11.5, nx - 3, ny + 6, 9));
      set("chest", "d", capsule(sx + 7, sy + 4, 5.5, nx + 1, ny + 12, 4));
      const stripe = (k: number) => {
        const x = k < 0.5 ? mix(hx, mx, k * 2) : mix(mx, sx, k * 2 - 1);
        const y = k < 0.5 ? mix(hy, my, k * 2) : mix(my, sy, k * 2 - 1);
        return `M${x.toFixed(1)} ${(y - 12.4).toFixed(1)}q3 5 1 10`;
      };
      set("stripes", "d", stripe(0.22) + stripe(0.45) + stripe(0.68));
      set("haunch", "d", `M${(hx - 5).toFixed(1)} ${(hy - 8).toFixed(1)}q15 1 11 17`);

      // Tail: each joint is a spring chasing the pose, so it lags, overshoots and whips.
      const ax = (f.speed - lastSpeed) / Math.max(f.dt, 0.001);
      const ay = (f.vy - lastVy) / Math.max(f.dt, 0.001);
      lastSpeed = f.speed; lastVy = f.vy;
      const kick = clamp(ax * 0.004 - ay * 0.0022, -9, 9);
      let tx = hx - 11, ty = hy - 5;
      let d = "", rings = "";
      for (let i = 0; i < TAIL; i++) {
        const want = p.tb + p.tc * i + (f.calm ? 0 : s(f.now * p.tf - i * 0.55) * p.ta * (0.35 + i / TAIL));
        if (f.calm) angle[i] = want;
        else {
          spin[i] += ((want - angle[i]) * (170 - i * 10) - spin[i] * (15 - i * 0.6) + kick * i * 0.5) * f.dt;
          angle[i] += spin[i] * f.dt;
        }
        let qx = tx + Math.cos(angle[i]) * 4.6, qy = ty + Math.sin(angle[i]) * 4.6;
        if (qy > -3.5) qy = -3.5; // lies on the floor, never under it
        qx = Number.isFinite(qx) ? qx : tx;
        const r = 5.2 - i * 0.22;
        d += capsule(tx, ty, r, qx, qy, r - 0.22);
        if (i === 4 || i === 6 || i === 8) rings += capsule(tx, ty, r - 0.4, mix(tx, qx, 0.45), mix(ty, qy, 0.45), r - 0.5);
        tx = qx; ty = qy;
      }
      set("tail", "d", d);
      set("rings", "d", rings);

      // Head.
      const yaw = p.yaw * f.face * turn;
      set("head", "transform", `translate(${nx.toFixed(1)} ${ny.toFixed(1)}) rotate(${((p.hr * 180) / Math.PI).toFixed(1)})`);
      set("face", "transform", `translate(${(yaw * 7).toFixed(1)} 0)`);
      set("muzzle", "transform", `translate(${(yaw * 10).toFixed(1)} 0)`);
      if (f.now > twitchAt) { twitch = 1; twitchSide = Math.random() < 0.5 ? 0 : 1; twitchAt = f.now + 3 + Math.random() * 6; }
      twitch = Math.max(0, twitch - f.dt * 4);
      const flick = f.calm ? 0 : s(twitch * Math.PI * 3) * twitch * 14;
      set("earL", "transform", `translate(${(yaw * 3).toFixed(1)} 0) rotate(${(-p.ear * 38 - (twitchSide === 0 ? flick : 0)).toFixed(1)} -10 -10)`);
      set("earR", "transform", `translate(${(yaw * 1).toFixed(1)} 0) rotate(${(p.ear * 38 + (twitchSide === 1 ? flick : 0)).toFixed(1)} 10 -10)`);
      if (f.now > blinkAt) { blinkUntil = f.now + (f.happy ? 0.7 : 0.13); blinkAt = f.now + 2 + Math.random() * 4; }
      const glad = f.happy && p.eye > 0.5 && act !== "held";
      const open = glad ? 0 : f.now < blinkUntil && !f.calm ? 0.08 : p.eye;
      set("eyes", "display", open > 0.2 ? "inline" : "none");
      set("eyes", "transform", `translate(0 -1) scale(1 ${Math.max(open, 0.2).toFixed(2)}) translate(0 1)`);
      set("lids", "display", open <= 0.2 && !glad ? "inline" : "none");
      set("glad", "display", glad ? "inline" : "none");
      const wide = act === "crouch" || act === "stalk" || act === "swat" ? 1.6 : 1;
      const lx = clamp(f.lookX * turn, -1, 1) * 1.6, ly = clamp(f.lookY, -1, 1) * 1.4;
      set("pupilL", "transform", `translate(${(-7.5 + lx).toFixed(1)} ${(-1 + ly).toFixed(1)}) scale(${wide} 1)`);
      set("pupilR", "transform", `translate(${(7.5 + lx).toFixed(1)} ${(-1 + ly).toFixed(1)}) scale(${wide} 1)`);
      for (const k of ["beg", "void", "shades"]) set(k, "display", f.mood?.eyes === k ? "inline" : "none");
      set("mouth", "display", p.mouth > 0.1 ? "inline" : "none");
      set("mouth", "ry", (p.mouth * 4.5).toFixed(1));
      set("smile", "display", p.mouth > 0.1 ? "none" : "inline");

      const cx = mix(sx, nx, 0.62), cy = mix(sy, ny, 0.62);
      set("collar", "d", `M${(cx - 8).toFixed(1)} ${(cy - 1).toFixed(1)}q7 9 17 5`);
      set("bell", "transform", `translate(${(cx + 3 + s(f.now * 11) * (act === "move" ? 1 : 0)).toFixed(1)} ${(cy + 7).toFixed(1)})`);
      const lowest = Math.max(p.f0y, p.b0y);
      set("shadow", "rx", (clamp(34 + lowest, 14, 34)).toFixed(0));
      set("shadow", "cx", (mx + 2).toFixed(0));
      set("shadow", "display", act === "held" || act === "hang" || act === "air" ? "none" : "inline");

      // Rolling over, for the trick.
      roll = act === "belly" && f.t < 0.6 ? Math.sin((f.t / 0.6) * Math.PI) * 0.25 : 0;
      svg.style.transform = roll ? `scaleY(${(1 - roll).toFixed(2)})` : "";
    },
  };
}
