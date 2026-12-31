// The cat's mind: needs, a weighted choice of things to do, a little physics, and the visitor's input.
// Everything is written straight to the DOM, so nothing re-renders while the cat moves.
import { meow, purr } from "./meow";
import { DOOR_CLICKS, readPets, writePets } from "./pet";
import { AMBIENT, PET_LINES, linesFor } from "./lines";
import { createRig, type Act, type Mood } from "./rig";
import type { Kit, Step } from "./kit";
import { goFishing } from "./fishing";
import { MOODS, mood, type MoodId } from "./moods";
import type { Line } from "./pond";
import { BADGES, change, earn, note, readLife, saveLife } from "./life";

const TOY_NAMES = ["yarn", "bowl", "bird", "mouse", "feather", "string", "box", "dot", "shelf", "glass", "shards", "tiny", "keyboard"] as const;
type Toy = (typeof TOY_NAMES)[number];
type Point = { x: number; y: number };

export type Play = "feed" | "yarn" | "feather" | "laser" | "mouse" | "box" | "nap" | "five" | "spin" | "belly" | "zoom" | MoodId;
export type PetControls = {
  play: (what: Play) => void;
  rename: (name: string) => void;
  page: (pathname: string) => void;
  destroy: () => void;
};

type Hooks = {
  openAdmin: () => void;
  openMenu: (menu: { x: number; y: number; laser: boolean }) => void;
};

const BUSY = "a[href], button, input, textarea, select, summary, label, [role=button], [role=link]";
const LEDGES = "main [class*='rounded'][class*='border'], main article, main [data-slot='card']";
const GRAVITY = 1700;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const toward = (v: number, to: number, by: number) => (v < to ? Math.min(v + by, to) : Math.max(v - by, to));

export function createPet(layer: HTMLElement, hooks: Hooks): PetControls {
  const $ = <E extends Element>(s: string) => layer.querySelector<E>(s)!;
  const body = $<HTMLElement>(".cat-body");
  const bounce = $<HTMLElement>(".cat-bounce");
  const art = $<SVGSVGElement>(".cat-art");
  const hit = $<HTMLButtonElement>(".cat-hit");
  const toyButton = $<HTMLButtonElement>(".cat-toybtn");
  const bubble = $<HTMLElement>(".cat-bubble");
  const toys = Object.fromEntries(
    TOY_NAMES.map((n) => [n, $<HTMLElement>(`[data-toy="${n}"]`)])
  ) as Record<Toy, HTMLElement>;
  const rig = createRig(art);
  const life = readLife();

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dark = () => document.documentElement.classList.contains("dark");
  const night = () => new Date().getHours() >= 23 || new Date().getHours() < 6;

  let W = body.offsetWidth || 112;
  let H = body.offsetHeight || W * 0.767;
  let unit = W / 120; // pixels per rig unit
  let vw = layer.clientWidth;
  let vh = layer.clientHeight;
  const floor = () => vh - 6;
  const minX = () => W * 0.55;
  const maxX = () => vw - W * 0.55;

  // x is the middle of the cat, y its feet.
  let x = maxX() - 20;
  let y = floor();
  let v = 0; // along the ground, px/s
  let vy = 0; // up and down, px/s
  let dir = -1;
  let turning = -1; // eases towards dir
  let act: Act = "sit";
  let actTime = 0;
  let ledge: Element | null = null;
  let mode = "";
  let plan: Step[] = [];
  let stepTime = 0;
  let now = 0;
  let awakeUntil = 0;
  let happyUntil = 0;
  let lastInput = performance.now();
  let lastPet = 0;
  let lastTyped = -Infinity;
  let pathname = window.location.pathname;
  let bubbleUntil = 0;
  let nextChatter = performance.now() + 3000;
  let pointer: { x: number; y: number; at: number } | null = null;
  let watch: Point | null = null; // what the eyes are on
  let feeling: Mood | null = null;
  let leaving: (() => void) | null = null;
  let lastMood = "";
  let press: { id: number; x: number; y: number; moved: boolean; long: boolean; timer: number } | null = null;
  let frame = 0;
  let skipped = 0;
  let written = "";
  let shyCheck = 0;
  let needsAt = 0;
  let nextZ = 0;
  let walked = 0;
  let paw = 0;
  const timers = new Set<number>();
  const prints: HTMLElement[] = [];

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const effect = (cls: string) => {
    bounce.className = "cat-bounce";
    void bounce.offsetWidth; // restart the animation
    bounce.className = `cat-bounce ${cls}`;
  };

  const say = (text: string, ms = 2600, dots = 0) => {
    bubble.textContent = text;
    if (dots >= 5) {
      const row = document.createElement("span");
      row.className = "cat-dots";
      row.setAttribute("aria-hidden", "true");
      for (let i = 0; i < DOOR_CLICKS; i++) row.appendChild(document.createElement("i")).className = i < dots ? "on" : "";
      bubble.appendChild(row);
    }
    bubble.style.visibility = "visible";
    bubbleUntil = performance.now() + ms;
    nextChatter = performance.now() + rand(24000, 45000);
  };
  const who = () => life.name || "the cat";
  const award = (id: keyof typeof BADGES) => {
    if (earn(id)) later(() => say(`★ ${BADGES[id]}`, 2800), 900);
  };

  const float = (char: string, color: string, count = 3) => {
    for (let i = 0; i < count; i++) {
      const wrap = document.createElement("span");
      wrap.className = "cat-fx";
      wrap.setAttribute("aria-hidden", "true");
      wrap.style.transform = `translate(${x + rand(-22, 18) + (char === "z" ? dir * 24 : 0)}px, ${y - H * 0.8}px)`;
      const inner = wrap.appendChild(document.createElement("span"));
      inner.textContent = char;
      inner.style.color = color;
      inner.style.setProperty("--dx", `${rand(-14, 20)}px`);
      inner.style.animationDelay = `${i * 0.15}s`;
      layer.appendChild(wrap);
      later(() => wrap.remove(), 2200);
    }
  };

  /** A faint paw print, reused from a small pool. */
  const print = () => {
    paw = (paw + 1) % 10;
    let el = prints[paw];
    if (!el) {
      el = document.createElement("span");
      el.className = "cat-print";
      el.setAttribute("aria-hidden", "true");
      el.appendChild(document.createElement("i"));
      layer.prepend(el);
      prints[paw] = el;
    }
    el.style.transform = `translate(${x - dir * 14}px, ${y - 7 + (paw % 2) * 3}px) rotate(${dir * 90}deg)`;
    const mark = el.firstChild as HTMLElement;
    mark.className = "";
    void mark.offsetWidth;
    mark.className = "on";
  };

  const put = (name: Toy, tx: number, ty: number, turn = 0, flip = 1) => {
    const el = toys[name];
    el.style.display = "block";
    el.style.transform = `translate(${tx - el.clientWidth / 2}px, ${ty - el.clientHeight}px) rotate(${turn}deg) scaleX(${flip})`;
  };
  const hide = (...names: Toy[]) => names.forEach((n) => (toys[n].style.display = "none"));

  const face = (to: number) => {
    if (Math.abs(to - x) > 2) dir = to > x ? 1 : -1;
  };
  const be = (next: Act) => {
    if (next !== act) {
      act = next;
      actTime = 0;
    }
  };

  /* ── steps ─────────────────────────────────────────────── */
  const hold =
    (a: Act, seconds: number): Step =>
    (_, t) => {
      be(a);
      return t >= seconds;
    };
  const act_ =
    (fn: () => void): Step =>
    () => {
      fn();
      return true;
    };
  const bounds = (): [number, number] => {
    if (!ledge) return [-W, vw + W];
    const r = ledge.getBoundingClientRect();
    return [r.left + 24, r.right - 24];
  };
  /** Accelerate, cruise, slow down on arrival. Returns true once there. */
  const drive = (dt: number, to: number, speed: number, stalking = false) => {
    const [a, b] = bounds();
    const goal = clamp(to, a, Math.max(a, b));
    const d = goal - x;
    if (Math.abs(d) < 3 && Math.abs(v) < 60) {
      x = goal;
      v = 0;
      be("stand");
      return true;
    }
    const accel = speed > 220 ? 900 : 420;
    const want = Math.sign(d) * Math.min(speed, Math.sqrt(2 * accel * 0.8 * Math.abs(d)) + 8);
    if (Math.sign(want) !== dir && Math.abs(v) < 40) dir = Math.sign(want) || dir;
    // Turn on the spot before setting off the other way.
    v = toward(v, Math.abs(turning - dir) > 0.5 || Math.sign(want) !== dir ? 0 : want, accel * dt);
    x += v * dt;
    be(Math.abs(v) < 6 ? "stand" : stalking ? "stalk" : "move");
    return false;
  };
  const go =
    (target: () => number, speed: number, stalking = false): Step =>
    (dt) =>
      drive(dt, target(), speed, stalking);
  const leap = (target: () => Point, height = 60): Step => {
    let from: Point | null = null;
    let first = { x: 0, y: 0 };
    let up = 0;
    let time = 0;
    let fall = 0;
    return (_, t) => {
      if (!from) {
        from = { x, y };
        first = target();
        const apex = Math.min(from.y, first.y) - height;
        up = Math.sqrt((2 * (from.y - apex)) / GRAVITY);
        time = up + Math.sqrt((2 * Math.max(first.y - apex, 1)) / GRAVITY);
        fall = up * GRAVITY;
        face(first.x);
        turning = dir;
      }
      const k = Math.min(t / time, 1);
      const to = target(); // ledges move with the page
      const s = Math.min(t, time);
      x = from.x + (first.x - from.x) * k + (to.x - first.x) * k;
      y = from.y - fall * s + (GRAVITY * s * s) / 2 + (to.y - first.y) * k;
      vy = -fall + GRAVITY * s;
      v = ((first.x - from.x) / time) * 0.4;
      be("air");
      if (k < 1) return false;
      x = to.x;
      y = to.y;
      rig.land(vy / unit);
      v = vy = 0;
      return true;
    };
  };

  const clearToys = () => hide(...(Object.keys(toys) as Toy[]));
  const run = (name: string, ...steps: Step[]) => {
    leaving?.();
    leaving = null;
    feeling = null;
    bounce.classList.remove("cat-bread", "cat-boxed");
    clearToys();
    mode = name;
    plan = steps;
    stepTime = 0;
    watch = null;
    vy = 0;
    body.dataset.mode = name;
  };
  const down = () => {
    ledge = null;
    y = floor();
  };

  /* ── things to do ──────────────────────────────────────── */
  const somewhere = () => {
    const far = rand(minX(), maxX());
    return Math.abs(far - x) < 120 ? clamp(x + (x > vw / 2 ? -1 : 1) * rand(150, 320), minX(), maxX()) : far;
  };
  const away = (d: number) => clamp(x + (x > vw / 2 ? -1 : 1) * d, 40, vw - 40);

  const findLedge = (near = false) => {
    const spot = document.querySelector("[data-cat-ledge]");
    const list = spot ? [spot] : Array.from(document.querySelectorAll(LEDGES));
    const fits = list.filter((el) => {
      if (el === ledge) return false;
      const r = el.getBoundingClientRect();
      if (near && (Math.abs(r.left + r.width / 2 - x) > 460 || Math.abs(r.top - y) > 260)) return false;
      return (spot ? true : r.height >= 60) && r.width >= W * 1.2 && r.top > H + 70 && r.top < vh - H && r.left < vw - W && r.right > W;
    });
    return fits.length ? pick(fits) : null;
  };

  const onTop = (el: Element) => () => {
    const r = el.getBoundingClientRect();
    const lo = Math.max(r.left + 34, minX());
    return { x: clamp(x, lo, Math.max(lo, Math.min(r.right - 34, maxX()))), y: r.top };
  };
  const along = () => {
    const [a, b] = bounds();
    return rand(a, Math.max(a, b));
  };

  const perch = (el: Element) => {
    const at = onTop(el);
    const under = at().x;
    const lost = el.hasAttribute("data-cat-ledge");
    let stroll = 0;
    run(
      "perch",
      go(() => under, lost ? 320 : 150),
      hold("crouch", 0.55),
      leap(at, 46),
      act_(() => {
        ledge = el;
        stroll = along();
        award("climb");
        if (lost) {
          say("found it. nothing down there.", 3500);
          window.dispatchEvent(new CustomEvent("cat:arrived"));
        }
      }),
      hold("stand", 0.8),
      go(() => stroll, 55),
      hold("sit", 2.5),
      // Sometimes on to the next card before settling.
      act_(() => {
        const next = !lost && Math.random() < 0.6 ? findLedge(true) : null;
        if (!next) return;
        const to = onTop(next);
        plan.splice(1, 0, hold("crouch", 0.6), leap(to, 50), act_(() => (ledge = next)), hold("sit", 2));
      }),
      hold(pick(["loaf", "groom", "sit", "knead"] as const), rand(5, 9))
    );
  };

  const hopDown = () => {
    const off = () => ({ x: clamp(x + dir * 90, minX(), maxX()), y: floor() });
    ledge = null;
    let to: Point | null = null;
    run("hop-down", hold("crouch", 0.35), leap(() => (to ??= off()), 20), hold("sit", 1));
  };

  function chaseYarn(bx: number, by: number) {
    let bvx = (bx > x ? 1 : -1) * rand(120, 240);
    let bvy = -180;
    let turn = 0;
    let hits = 0;
    let cool = 0;
    const roll = (dt: number) => {
      bvy += GRAVITY * 0.6 * dt;
      bx += bvx * dt;
      by += bvy * dt;
      if (by > floor()) {
        by = floor();
        bvy = bvy > 90 ? -bvy * 0.55 : 0;
        bvx *= 1 - 0.9 * dt;
      }
      if (bx < 16 || bx > vw - 16) {
        bx = clamp(bx, 16, vw - 16);
        bvx = -bvx;
      }
      turn += bvx * dt * 3;
      put("yarn", bx, by, turn);
      watch = { x: bx, y: by - 12 };
    };
    run(
      "yarn",
      (dt, t) => {
        roll(dt);
        const reach = W * 0.46;
        const to = clamp(bx - Math.sign(bx - x) * reach, minX(), maxX());
        if (Math.abs(bx - x) > reach + 12) drive(dt, to, 300);
        else {
          face(bx);
          v = toward(v, 0, 1200 * dt);
          x += v * dt;
          be("swat");
          if (t > cool && by > floor() - 40 && Math.abs(bvx) < 110) {
            bvx = (hits % 2 ? -dir : dir) * rand(180, 320);
            bvy = -rand(180, 360);
            hits++;
            cool = t + 0.5;
          }
        }
        return hits >= 4 || t > 10;
      },
      (dt, t) => {
        roll(dt);
        be("sit");
        return t > 1.5;
      },
      act_(() => {
        hide("yarn");
        happyUntil = now + 2000;
        change({ fun: 30, energy: -8, bond: 3 });
        award("yarn");
      })
    );
  }

  function feed() {
    const bx = away(rand(130, 220));
    let by = -20;
    let fallSpeed = 0;
    let side = 1;
    run(
      "feed",
      (dt) => {
        fallSpeed += GRAVITY * 0.5 * dt;
        by = Math.min(by + fallSpeed * dt, floor() + 2);
        put("bowl", bx, by);
        watch = { x: bx, y: by };
        be("sit");
        return by >= floor() + 2;
      },
      act_(() => (side = x < bx ? -1 : 1)),
      (dt) => {
        put("bowl", bx, floor() + 2);
        watch = { x: bx, y: floor() };
        const done = drive(dt, bx + side * unit * 38, 260);
        if (done) dir = -side;
        return done && Math.abs(turning - dir) < 0.05;
      },
      (_, t) => {
        put("bowl", bx, floor() + 2);
        be("eat");
        toys.bowl.dataset.empty = t > 2 ? "true" : "false";
        return t > 3.2;
      },
      act_(() => {
        toys.bowl.dataset.empty = "false";
        happyUntil = now + 3000;
        change({ food: 40, bond: 4, fun: 5 });
        note(`Ate a full bowl. ${life.food > 90 ? "Stuffed." : "Would eat again."}`);
        award("fed");
        say(pick(["nom.", "more. always more.", "acceptable."]));
        float("♥", "#ec4899");
      }),
      hold("sit", 0.6),
      hold("groom", 2.8)
    );
  }

  function laser() {
    let until = 0;
    run("laser", (dt) => {
      until ||= now + 14;
      const tx = clamp(pointer?.x ?? vw / 2, 8, vw - 8);
      const ty = clamp(pointer?.y ?? floor() - 10, 8, floor());
      put("dot", tx, ty + 5);
      watch = { x: tx, y: ty };
      if (Math.abs(tx - x) > W * 0.4) drive(dt, clamp(tx - Math.sign(tx - x) * W * 0.3, minX(), maxX()), 360);
      else if (ty < floor() - H * 1.1) {
        v = 0;
        plan.splice(0, 0, hold("crouch", 0.5), leap(() => ({ x: clamp(tx, minX(), maxX()), y: floor() }), clamp(floor() - ty, 50, 240)));
        stepTime = 0;
        return false;
      } else {
        v = 0;
        face(tx);
        be("swat");
      }
      return now > until;
    }, act_(() => {
      hide("dot");
      change({ fun: 25, energy: -10, bond: 2 });
      say("it was never there, was it.");
    }));
  }

  /** A feather on a string. Follows the pointer; on touch screens it waves itself. */
  function feather() {
    const hover = window.matchMedia("(hover: hover)").matches;
    let ax = away(160);
    let fx = ax, fy = floor() - 160, fvx = 0, fvy = 0;
    let caught = 0;
    let cool = 1.2;
    const swing = (dt: number, t: number) => {
      const held = pointer && (hover || performance.now() - pointer.at < 1500);
      const hx = held ? clamp(pointer!.x, 20, vw - 20) : ax + Math.sin(t * 1.3) * 110;
      const hy = held ? clamp(pointer!.y, 20, floor() - 60) : floor() - 190 + Math.sin(t * 2.1) * 30;
      fvx += ((hx - fx) * 38 - fvx * 4.5) * dt;
      fvy += ((hy + 70 - fy) * 38 - fvy * 4.5) * dt;
      fx += fvx * dt;
      fy = Math.min(fy + fvy * dt, floor() - 4);
      const len = Math.hypot(fx - hx, fy - 30 - hy);
      put("feather", fx, fy, clamp(-fvx * 0.12, -50, 50));
      const el = toys.string;
      el.style.display = "block";
      el.style.transform = `translate(${hx}px, ${hy}px) rotate(${Math.atan2(fy - 30 - hy, fx - hx)}rad) scaleX(${len / 100})`;
      watch = { x: fx, y: fy - 16 };
    };
    let clock = 0;
    const play: Step = (dt) => {
      clock += dt;
      swing(dt, clock);
      const low = floor() - fy < 230;
      if (Math.abs(fx - x) > 80) drive(dt, clamp(fx - Math.sign(fx - x) * 60, minX(), maxX()), 210, clock % 4 < 1.6);
      else {
        v = 0;
        face(fx);
        be(clock > cool - 0.7 ? "crouch" : "sit");
        if (low && clock > cool) {
          cool = clock + rand(2.2, 3.4);
          let to: Point | null = null;
          plan.splice(
            0,
            0,
            leap(() => (to ??= { x: clamp(fx, minX(), maxX()), y: floor() }), clamp(floor() - fy - 10, 40, 190)),
            act_(() => {
              if (Math.hypot(fx - x, fy - (y - 30)) < 130) {
                caught++;
                fvx = dir * 500;
                fvy = -400;
                float("✦", "#8b5cf6", 2);
              }
            })
          );
          stepTime = 0;
          return false;
        }
      }
      return clock > 16 || caught >= 4;
    };
    run(
      "feather",
      play,
      act_(() => {
        hide("feather", "string");
        happyUntil = now + 2500;
        change({ fun: 35, energy: -12, bond: 4 });
        if (caught) award("feather");
        say(caught ? `caught it ${caught}×.` : "next time, feather.");
      }),
      hold("sit", 1)
    );
    ax = clamp(ax, 140, Math.max(140, vw - 140));
  }

  /** A mouse scurries in; if the pounce lands, it is delivered as a present. */
  function mouse() {
    const from = x > vw / 2 ? -1 : 1;
    let mx = from < 0 ? -30 : vw + 30;
    let md = -from;
    const show = () => {
      put("mouse", mx, floor() + 1, 0, md);
      watch = { x: mx, y: floor() - 8 };
    };
    const stop = clamp(x + from * rand(230, 330), 50, vw - 50);
    run(
      "mouse",
      (dt, t) => {
        mx = toward(mx, stop, 190 * dt * (Math.sin(t * 7) > -0.3 ? 1 : 0.1));
        show();
        face(mx);
        be("sit");
        return Math.abs(mx - stop) < 1;
      },
      (dt, t) => {
        md = Math.sin(t * 1.7) > 0 ? 1 : -1; // sniffs about
        show();
        const done = drive(dt, clamp(mx - Math.sign(mx - x) * 130, minX(), maxX()), 70, true);
        return done || t > 4;
      },
      (_, t) => {
        show();
        face(mx);
        be("crouch");
        return t > 1.3;
      },
      leap(() => ({ x: clamp(mx, minX(), maxX()), y: floor() }), 44),
      act_(() => {
        hide("mouse");
        happyUntil = now + 3000;
        change({ fun: 35, energy: -10, bond: 5 });
        award("mouse");
        note("Caught a mouse and presented it. You're welcome.");
      }),
      hold("swat", 1),
      (dt) => {
        // Carried home in the mouth.
        const done = drive(dt, clamp(vw / 2, minX(), maxX()), 80);
        put("mouse", x + dir * unit * 36, y - unit * 30, dir * 20, dir);
        return done;
      },
      (_, t) => {
        put("mouse", x + dir * unit * 46, floor() + 1, 180, dir);
        be("sit");
        if (t < 0.05) say("a present. for you.", 2800);
        return t > 4;
      },
      act_(() => hide("mouse"))
    );
  }

  function birdVisit() {
    let bx = x < vw / 2 ? vw + 30 : -30;
    let by = floor() - 220;
    const land = away(rand(220, 320));
    const show = (flying: boolean) => {
      toys.bird.dataset.flying = String(flying);
      put("bird", bx, by, 0, x < bx ? -1 : 1);
      watch = { x: bx, y: by - 10 };
    };
    run(
      "bird",
      (dt) => {
        bx = toward(bx, land, 240 * dt);
        by = toward(by, floor(), (220 / Math.max(1, Math.abs(bx - land) / 90)) * dt);
        show(true);
        face(bx);
        be("sit");
        return Math.abs(bx - land) < 1 && by > floor() - 1;
      },
      (dt, t) => {
        by = floor() - Math.max(0, Math.sin(t * 9)) * 4; // hops
        show(false);
        const done = drive(dt, clamp(bx - Math.sign(bx - x) * 140, minX(), maxX()), 60, true);
        return done || t > 5;
      },
      (_, t) => {
        show(false);
        face(bx);
        be("crouch");
        if (t < 0.05) say("ek ek ek…", 1400);
        return t > 1.4;
      },
      act_(() => {
        const at = bx;
        let t0 = 0;
        plan.splice(
          1,
          0,
          leap(() => ({ x: clamp(at, minX(), maxX()), y: floor() }), 90),
          (dt, t) => {
            t0 = t;
            bx += dir * 160 * dt;
            by -= 260 * dt;
            show(true);
            be("sit");
            return t0 > 1.8;
          },
          act_(() => {
            hide("bird");
            change({ fun: 20, energy: -6 });
            note("A bird visited. It got away, this time.");
            award("bird");
          })
        );
      })
    );
  }

  function boxHide() {
    const bx = away(rand(150, 240));
    const show = () => put("box", bx, floor() + 4);
    run(
      "box",
      (dt, t) => {
        show();
        watch = { x: bx, y: floor() - 30 };
        return drive(dt, bx + (x < bx ? -1 : 1) * W * 0.75, 200) || t > 6;
      },
      (_, t) => {
        show();
        face(bx);
        be("crouch");
        return t > 0.7;
      },
      leap(() => ({ x: bx, y: floor() }), 66),
      (_, t) => {
        show();
        // Ducks out of sight, then peeks.
        y = floor() + clamp(t < 2.6 ? t * 90 : (3.2 - t) * 80, 0, 40);
        be("sit");
        if (t > 3.2 && t - 0.05 <= 3.2) say("boo.", 1600);
        return t > 7;
      },
      act_(() => {
        y = floor();
        happyUntil = now + 2000;
        change({ fun: 20, bond: 2 });
        note("Sat in the box. It fit. I sat.");
        award("box");
      }),
      (_, t) => {
        show();
        be("loaf");
        return t > 4;
      },
      leap(() => ({ x: clamp(bx - 110, minX(), maxX()), y: floor() }), 50),
      act_(() => hide("box"))
    );
  }

  const trick = (id: "five" | "spin" | "belly" | "zoom") => {
    if (id === "zoom") {
      const a = x > vw / 2 ? minX() : maxX();
      const b = x > vw / 2 ? maxX() - 20 : minX() + 20;
      return run("zoom", hold("crouch", 0.6), go(() => a, 420), go(() => b, 420), go(somewhere, 420), hold("sit", 1.5));
    }
    if (id === "spin") return run("spin", hold("crouch", 0.3), act_(() => effect("cat-spin")), hold("sit", 1.6));
    run(id, hold("sit", 0.5), hold(id, 2.4), hold("sit", 1));
  };

  const kit: Kit = {
    get x() { return x; }, set x(n) { x = n; },
    get y() { return y; }, set y(n) { y = n; },
    get v() { return v; }, set v(n) { v = n; },
    get vy() { return vy; }, set vy(n) { vy = n; },
    get dir() { return dir; }, set dir(n) { dir = n; },
    get mood() { return feeling; }, set mood(m) { feeling = m; },
    get watch() { return watch; }, set watch(p) { watch = p; },
    get unit() { return unit; },
    get W() { return W; },
    get vw() { return vw; },
    get vh() { return vh; },
    floor, minX, maxX, clearSpot: () => clearSpot(), run, be, face, drive, hold, go, leap, say, float, effect,
    onLeave: (fn) => (leaving = fn),
    act: act_,
    land: (speed) => rig.land(speed / unit),
    put: (name, tx, ty, turn, flip) => put(name as Toy, tx, ty, turn, flip),
    hide: (...names) => hide(...(names as Toy[])),
    toy: (name) => toys[name as Toy],
    reward: (by, text) => {
      change(by);
      if (text) note(text);
    },
    happy: (ms) => (happyUntil = now + ms),
  };

  const behaviours: Record<string, () => void> = {
    ...Object.fromEntries(MOODS.map(([id]) => [id, () => mood(kit, (lastMood = id))])),
    mood: () => {
      const rest = MOODS.filter(([id]) => id !== lastMood);
      behaviours[pick(rest)[0]]();
    },
    sit: () => run("sit", hold("sit", rand(3, 6))),
    groom: () => run("groom", hold("sit", 0.6), hold("groom", rand(3, 5)), hold("sit", 1)),
    yawn: () => run("yawn", hold("sit", 0.4), hold("yawn", 1.5), hold("sit", 1)),
    stretch: () => run("stretch", hold("stand", 0.4), hold("stretch", 2), hold("stand", 0.6), hold("sit", 1)),
    loaf: () => run("loaf", hold("loaf", rand(6, 11))),
    knead: () => run("knead", hold("stand", 0.4), hold("knead", rand(3, 5)), hold("loaf", 4)),
    sleep: () => run("sleep", hold("yawn", 1.3), hold("loaf", 1.5), hold("sleep", rand(10, 18)), hold("stretch", 1.6)),
    walk: () => {
      const to = somewhere();
      run("walk", go(() => to, life.energy < 30 ? 40 : 60), hold("stand", 0.7), hold("sit", rand(1, 3)));
    },
    trot: () => {
      const to = somewhere();
      run("trot", go(() => to, 170), hold("stand", 0.5), hold("sit", 1.5));
    },
    run: () => trick("zoom"),
    jump: () => {
      let to: Point | null = null;
      run("jump", hold("crouch", 0.5), leap(() => (to ??= { x: clamp(x + pick([-1, 1]) * rand(120, 220), minX(), maxX()), y: floor() }), 90), hold("sit", 1));
    },
    pounce: () => {
      const to = somewhere();
      let mid = 0;
      run("pounce", act_(() => (mid = x + (to - x) * 0.55)), go(() => mid, 45, true), hold("crouch", 1.1), leap(() => ({ x: to, y: floor() }), 60), hold("swat", 0.9), hold("sit", 1.2));
    },
    scratch: () => {
      const left = x < vw / 2;
      const at = () => (left ? unit * 30 : vw - unit * 30);
      run(
        "scratch",
        go(at, 90),
        act_(() => (dir = left ? -1 : 1)),
        hold("stand", 0.4),
        hold("scratch", 2.6),
        act_(() => note("Sharpened claws on the edge of your screen.")),
        hold("sit", 1.2),
        go(() => (left ? minX() + 70 : maxX() - 70), 60)
      );
    },
    beg: () => {
      const bx = away(90);
      run(
        "beg",
        (dt) => {
          put("bowl", bx, floor() + 2);
          toys.bowl.dataset.empty = "true";
          return drive(dt, bx - Math.sign(bx - x) * unit * 44, 70);
        },
        (_, t) => {
          put("bowl", bx, floor() + 2);
          face(pointer?.x ?? bx);
          be("sit");
          if (t < 0.05) say("bowl. empty. tragic.", 3200);
          return t > 7;
        },
        act_(() => {
          hide("bowl");
          toys.bowl.dataset.empty = "false";
        })
      );
    },
    peek: () => {
      const left = x < vw / 2;
      const off = left ? -W : vw + W;
      run(
        "peek",
        go(() => off, 260),
        hold("stand", 0.8),
        (dt) => {
          dir = turning = left ? 1 : -1;
          return drive(dt, left ? W * 0.15 : vw - W * 0.15, 40, true);
        },
        (_, t) => {
          be("stand");
          if (t < 0.05) say("peek.", 1500);
          return t > 2;
        },
        go(() => (left ? minX() + 60 : maxX() - 60), 70)
      );
    },
    perch: () => {
      const el = findLedge();
      if (el) perch(el);
      else behaviours.walk();
    },
    stalk: () => {
      const target = () => clamp(pointer?.x ?? somewhere(), minX(), maxX());
      let to = 0;
      run(
        "stalk",
        go(() => target() - Math.sign(target() - x) * 140, 48, true),
        hold("crouch", 1.2),
        act_(() => (to = target())),
        leap(() => ({ x: to, y: floor() }), clamp(floor() - (pointer?.y ?? floor()), 40, 200)),
        hold("swat", 0.8),
        hold("sit", 1.5)
      );
    },
    bird: birdVisit,
    mouse,
    box: boxHide,
    yarn: () => chaseYarn(away(220), floor() - 120),
    feed,
    feather,
    laser,
    five: () => trick("five"),
    spin: () => trick("spin"),
    belly: () => trick("belly"),
    zoom: () => trick("zoom"),
    nap: () => behaviours.sleep(),
  };

  const sleepy = () => now > awakeUntil && (dark() || performance.now() - lastInput > 180000);

  function choose() {
    if (ledge) return hopDown();
    y = floor();
    if (motion.matches) return run("rest", hold(sleepy() ? "sleep" : pick(["sit", "loaf"] as const), 20));
    if (sleepy()) return run("sleep", hold("sleep", 12));
    if (x < minX() || x > maxX()) return run("return", go(() => clamp(x, minX() + 30, maxX() - 30), 90), hold("sit", 1));
    if (document.querySelector("[data-cat-ledge]") && mode !== "perch" && mode !== "hop-down") {
      const el = findLedge();
      if (el) return perch(el);
    }
    const near = pointer && performance.now() - pointer.at < 4000 && pointer.y > vh - 300;
    const tired = life.energy < 25;
    const bored = life.fun < 35;
    const weights: [string, number][] = [
      ["walk", 22],
      ["trot", tired ? 0 : 8],
      ["run", tired ? 0 : bored ? 9 : 4],
      ["jump", tired ? 0 : 5],
      ["pounce", tired ? 0 : 7],
      ["sit", 9],
      ["groom", 8],
      ["yawn", tired ? 14 : 3],
      ["stretch", 5],
      ["loaf", tired ? 22 : 6],
      ["sleep", tired ? 26 : night() ? 10 : 2],
      ["knead", life.bond > 45 ? 7 : 2],
      ["scratch", bored ? 12 : 3],
      ["beg", life.food < 30 ? 30 : 0],
      ["peek", 4],
      ["perch", 14],
      ["box", 3],
      ["bird", 4],
      ["mouse", tired ? 0 : 4],
      ["yarn", tired ? 0 : 4],
      ["mood", tired ? 4 : 11],
      ["stalk", near && !tired ? (bored ? 40 : 24) : 0],
    ];
    let roll = Math.random() * weights.reduce((sum, [n, w]) => sum + (n === mode ? 0 : w), 0);
    for (const [name, w] of weights) {
      if (name === mode) continue;
      roll -= w;
      if (roll <= 0) return behaviours[name]();
    }
    behaviours.walk();
  }

  /** Keeps still and pleased, so ten pets in a row are easy. */
  const settle = (seconds: number) => {
    v = 0;
    run("petted", hold("sit", seconds));
  };

  function pet() {
    const t = performance.now();
    const double = t - lastPet < 320;
    lastPet = t;
    if (act === "sleep") purr();
    else meow();
    const next = readPets() + 1;
    if (next > DOOR_CLICKS) return; // the door is already opening
    writePets(next);
    change({ bond: 1.5, fun: 3 });
    award("pet");
    awakeUntil = now + 40000;
    happyUntil = now + 2500;
    if (y < floor() && !ledge) y = floor();
    settle(4);
    rig.twitchEar();
    effect(double ? "cat-spin" : "cat-hop");
    float("♥", "#ec4899");
    say(double && next < 5 ? "wheee!" : PET_LINES[next - 1], 4000, next);
    body.classList.add("cat-offer");
    later(() => body.classList.remove("cat-offer"), 6000);
    if (next < DOOR_CLICKS) return;
    hooks.openAdmin();
    later(() => writePets(0), 1500);
  }

  const openMenu = () => {
    awakeUntil = now + 60000;
    if (!ledge) y = floor();
    settle(12);
    bubbleUntil = 1;
    nextChatter = performance.now() + 20000;
    hooks.openMenu({ x, y: y - H, laser: window.matchMedia("(hover: hover)").matches && !motion.matches });
  };

  /* ── input ─────────────────────────────────────────────── */
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault(); // dragging the cat must not select the page
    hit.setPointerCapture(e.pointerId);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, long: false, timer: 0 };
    press.timer = later(() => {
      if (press && !press.moved) {
        press.long = true;
        openMenu();
      }
    }, 550);
  };
  const onDrag = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id || press.long) return;
    if (!press.moved) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) return;
      press.moved = true;
      clearTimeout(press.timer);
      ledge = null;
      awakeUntil = now + 40000;
      run("held", () => {
        be("held");
        return false;
      });
      body.classList.add("cat-held");
      say(pick(["hey!", "put me down.", "wheee"]), 1600);
    }
    x = clamp(e.clientX, minX(), maxX());
    // Held by the scruff: the body hangs under the finger.
    y = clamp(e.clientY + unit * 66, H, floor());
  };
  const drop = () => {
    let speed = 0;
    let bounced = false;
    run(
      "fall",
      (dt) => {
        if (motion.matches) {
          y = floor();
          return true;
        }
        speed += GRAVITY * dt;
        y += speed * dt;
        vy = speed;
        be("air");
        if (y < floor()) return false;
        y = floor();
        rig.land(Math.abs(speed) / unit);
        vy = 0;
        if (!bounced && speed > 700) {
          bounced = true;
          speed = -speed * 0.22;
          return false;
        }
        return true;
      },
      hold("stand", 0.5),
      hold("sit", 2)
    );
  };
  const onUp = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    clearTimeout(press.timer);
    const { moved, long } = press;
    press = null;
    body.classList.remove("cat-held");
    if (moved) drop();
    else if (!long && e.type === "pointerup") pet();
  };
  // Keyboard activation arrives as a click with no pointer behind it.
  const onClick = (e: MouseEvent) => e.detail === 0 && pet();
  const onMenu = (e: Event) => {
    e.preventDefault();
    if (press) {
      clearTimeout(press.timer);
      press.long = true;
    }
    openMenu();
  };
  // Stops for a hand that reaches for it.
  const onEnter = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && ["walk", "trot", "sit", "groom", "loaf", "knead", "stalk", "return", "move"].includes(mode) && (ledge || y >= floor() - 1)) settle(2.5);
  };

  const onMove = (e: PointerEvent) => {
    lastInput = performance.now();
    pointer = { x: e.clientX, y: e.clientY, at: lastInput };
  };
  const onKey = (e: KeyboardEvent) => {
    lastInput = performance.now();
    const field = e.target instanceof Element && e.target.closest("input, textarea");
    if (!field || layer.contains(field) || lastInput - lastTyped < 45000 || motion.matches || press) return;
    lastTyped = lastInput;
    const r = field.getBoundingClientRect();
    say(pick(["tap tap tap. may i help?", "i could sit on that keyboard.", "typing something nice?"]));
    if (ledge || sleepy()) return;
    v = 0;
    run("typing", (_, t) => {
      watch = { x: r.left + r.width / 2, y: r.top };
      face(watch.x);
      be("sit");
      return t > 4;
    });
  };
  const onTerminal = () => say("the black box. careful with rm.");

  let lastScroll = { y: window.scrollY, at: 0, startled: -Infinity };
  let settleTimer = 0;
  let lastHeading = "";
  let climbAt = 0;
  /** After you stop scrolling: notices the section, and sometimes hops up to join you. */
  const afterScroll = () => {
    if (motion.matches || press || sleepy() || !["walk", "trot", "sit", "loaf", "groom", "return"].includes(mode)) return;
    const heading = Array.from(document.querySelectorAll("main h1, main h2")).find((h) => {
      const top = h.getBoundingClientRect().top;
      return top > 60 && top < vh * 0.6;
    });
    const title = heading?.textContent?.trim().replace(/\s+/g, " ").slice(0, 28) ?? "";
    if (title && title !== lastHeading && !bubbleUntil && Math.random() < 0.5) say(`ooh, “${title}”.`);
    lastHeading = title;
    if (!ledge && performance.now() > climbAt && Math.random() < 0.45) {
      climbAt = performance.now() + 14000;
      const el = findLedge();
      if (el) perch(el);
    }
  };
  const onScroll = () => {
    const t = performance.now();
    lastInput = t;
    clearTimeout(settleTimer);
    settleTimer = later(afterScroll, 900);
    const speed = Math.abs(window.scrollY - lastScroll.y) / clamp(t - lastScroll.at, 16, 100);
    lastScroll = { ...lastScroll, y: window.scrollY, at: t };
    if (speed < 3.5 || mode === "fish" || t - lastScroll.startled < 9000 || motion.matches || press || sleepy() || y < floor() || ledge) return;
    lastScroll.startled = t;
    v = 0;
    run("startled", leap(() => ({ x, y: floor() }), 55), hold("stand", 1.2));
    say("whoa, slow down.", 1800);
  };

  let wasDark = dark();
  const themeWatch = new MutationObserver(() => {
    const isDark = dark();
    if (isDark === wasDark) return;
    wasDark = isDark;
    if (press) return;
    down();
    v = 0;
    if (isDark) {
      awakeUntil = 0;
      run("dusk", hold("sit", 0.6), hold("yawn", 1.6), hold("stretch", 1.4), hold("loaf", 1.2), hold("sleep", 10));
      say("lights out? nap time.", 2400);
    } else {
      awakeUntil = now + 10000;
      run("dawn", hold("loaf", 0.8), hold("yawn", 1.4), hold("stretch", 1.8), hold("sit", 1));
      say("morning already?", 2400);
    }
  });
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const resize = () => {
    W = body.offsetWidth || W;
    H = body.offsetHeight || H;
    unit = W / 120;
    vw = layer.clientWidth;
    vh = layer.clientHeight;
    x = clamp(x, minX(), maxX());
    if (!ledge) y = floor();
  };

  const covered = (px: number, py: number) =>
    document.elementsFromPoint(clamp(px, 0, vw - 1), clamp(py, 0, vh - 1)).some((el) => !layer.contains(el) && el.closest(BUSY));
  /** The nearest place on the floor with nothing tappable behind the cat. */
  const clearSpot = () => {
    for (let d = 0; d < vw; d += 40)
      for (const to of [x - d, x + d])
        if (to >= minX() && to <= maxX() && [-0.4, 0, 0.4].every((k) => [0.2, 0.55, 0.9].every((h) => !covered(to + W * k, floor() - H * h)))) return to;
    return clamp(x, minX(), maxX());
  };

  /** Fades and lets clicks through while a link or control is underneath. */
  const checkShy = () => {
    // Sample both tap targets closely: a small icon link must not slip between the points.
    const under = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cols = Math.ceil(r.width / 16) + 1;
      const rows = Math.ceil(r.height / 16) + 1;
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++)
          if (covered(r.left + (r.width * i) / (cols - 1), r.top + (r.height * j) / (rows - 1))) return true;
      return false;
    };
    const busy = !press && (under(toyButton) || under(hit));
    body.classList.toggle("cat-shy", busy);
    // Never settle down on top of a link: move along.
    if (busy && ["sit", "loaf", "groom", "sleep", "rest", "knead"].includes(mode) && !motion.matches && !ledge) {
      for (let i = 0; i < 8; i++) {
        const to = rand(minX(), maxX());
        if (covered(to, floor() - H * 0.3)) continue;
        const next = mode === "sleep" ? "sleep" : "sit";
        run("move", go(() => to, 70), hold(next, 8));
        break;
      }
    }
  };

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    // A resting cat only needs half the frames; a calm one, very few.
    const resting = !press && v === 0 && !bubbleUntil && (act === "sleep" || act === "loaf" || act === "sit");
    if (resting && ++skipped < (motion.matches ? 6 : 2)) return;
    skipped = 0;
    const t = time / 1000;
    const dt = now ? Math.min(t - now, 0.05) : 0.016;
    now = t;

    if (ledge) {
      const r = ledge.getBoundingClientRect();
      if (!ledge.isConnected || r.top < H * 0.6 || r.top > vh - 10 || x < r.left - 10 || x > r.right + 10) {
        ledge = null;
        drop();
      } else y = r.top;
    }

    if (!plan.length) choose();
    stepTime += dt;
    actTime += dt;
    const step = plan[0];
    // A step may splice new steps in ahead of itself; only drop it if it is still first.
    if (step?.(dt, stepTime) && plan[0] === step) {
      plan.shift();
      stepTime = 0;
    }
    const moving = act === "move" || act === "stalk";
    if (!moving && act !== "air") v = 0;

    // Turning passes through facing you.
    turning = toward(turning, dir, dt * (act === "air" ? 14 : 7));

    if (moving && !motion.matches && y >= floor() - 1) {
      walked += Math.abs(v) * dt;
      if (walked > 30) {
        walked = 0;
        print();
      }
    }

    const ms = performance.now();
    const look = watch ?? (pointer && ms - pointer.at < 5000 ? pointer : null);
    const hx = x + dir * unit * 25;
    const hy = y - unit * 52;
    const far = look ? Math.max(Math.hypot(look.x - hx, look.y - hy), 60) : 1;
    rig.draw({
      act,
      t: actTime,
      now,
      dt,
      speed: Math.abs(v) / unit,
      vy: vy / unit,
      face: turning,
      lookX: look ? (look.x - hx) / far : 0,
      lookY: look ? (look.y - hy) / far : 0,
      happy: now < happyUntil,
      mood: feeling,
      calm: motion.matches,
    });

    if (ms > needsAt) {
      needsAt = ms + 5000;
      change(act === "sleep" ? { energy: 4, food: -0.3 } : { energy: moving ? -0.8 : -0.15, food: -0.3, fun: -0.35 });
      if (night() && !sleepy()) award("night");
    }
    if (act === "sleep" && !motion.matches && ms > nextZ) {
      nextZ = ms + 1300;
      float("z", "#9ca3af", 1);
    }
    if (bubbleUntil && ms > bubbleUntil) {
      bubbleUntil = 0;
      bubble.style.visibility = "hidden";
      bubble.textContent = "";
    } else if (!bubbleUntil && ms > nextChatter && !sleepy() && !press) {
      const hour = new Date().getHours();
      const moods = [
        ...(life.food < 30 ? ["feed me. long-press."] : []),
        ...(life.fun < 35 ? ["bored. throw something."] : []),
        ...(night() ? ["it's late. go to bed."] : hour < 11 ? ["good morning. feed me."] : []),
      ];
      say(pick(moods.length && Math.random() < 0.5 ? moods : Math.random() < 0.7 ? linesFor(pathname) : AMBIENT), 3200);
    }
    if (ms > shyCheck) {
      shyCheck = ms + 120;
      checkShy();
    }

    const at = `translate3d(${(x - W / 2).toFixed(1)}px, ${(y - (H * 86) / 92).toFixed(1)}px, 0)`;
    if (at !== written) {
      written = at;
      body.style.transform = at;
      body.style.visibility = "visible";
    }
    if (bubbleUntil > 1) {
      const bw = bubble.offsetWidth;
      const by = y - H - bubble.offsetHeight;
      bubble.style.transform = `translate(${clamp(x - bw / 2, 6, Math.max(6, vw - bw - 6))}px, ${clamp(by, 6, vh)}px)`;
    }
  };

  const onVisibility = () => {
    cancelAnimationFrame(frame);
    layer.classList.toggle("cat-paused", document.hidden);
    now = 0;
    if (document.hidden) saveLife();
    else frame = requestAnimationFrame(tick);
  };
  const onMotion = () => {
    down();
    x = clamp(x, minX(), maxX());
    v = 0;
    clearToys();
    plan = [];
  };
  const command = (name: string) => {
    if (!Object.hasOwn(behaviours, name)) return;
    down();
    v = 0;
    x = clamp(x, minX(), maxX()); // it may have been away
    awakeUntil = now + 40000;
    behaviours[name]();
  };
  // Lets a behaviour be asked for by name (handy for trying them out).
  const onDo = (e: Event) => !motion.matches && command((e as CustomEvent<string>).detail);

  /** Something is dangling off the navbar. */
  const onFish = (e: Event) => {
    const line = (e as CustomEvent<Line>).detail;
    if (motion.matches || press || mode === "fall") return;
    const sleeping = act === "sleep";
    down();
    v = 0;
    x = clamp(x, minX(), maxX());
    awakeUntil = now + 45000;
    bubbleUntil = 1;
    nextChatter = performance.now() + 20000;
    line.cat = true;
    goFishing(kit, line, sleeping);
  };
  window.addEventListener("cat:fish", onFish);
  hit.addEventListener("pointerdown", onDown);
  hit.addEventListener("pointermove", onDrag);
  hit.addEventListener("pointerup", onUp);
  hit.addEventListener("pointercancel", onUp);
  hit.addEventListener("click", onClick);
  hit.addEventListener("contextmenu", onMenu);
  hit.addEventListener("pointerenter", onEnter);
  toyButton.addEventListener("click", openMenu);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("cat:do", onDo);
  window.addEventListener("open-terminal", onTerminal);
  window.addEventListener("pagehide", onHide);
  document.addEventListener("visibilitychange", onVisibility);
  motion.addEventListener("change", onMotion);
  function onHide() {
    saveLife();
  }

  // Walks in from the side (or is simply there when motion is reduced).
  if (!motion.matches && !dark() && !document.querySelector("[data-cat-ledge]")) {
    x = vw + W / 2;
    run("enter", go(() => maxX() - 60, 90), hold("stand", 0.5), hold("sit", 2));
  }
  frame = requestAnimationFrame(tick);

  return {
    play(what) {
      awakeUntil = now + 60000;
      change({ bond: 0.5 });
      if (motion.matches) {
        // No chasing: the treat simply happens.
        happyUntil = now + 3000;
        if (what === "feed") {
          change({ food: 40, bond: 3 });
          award("fed");
        }
        say(what === "feed" ? "nom." : "maybe later. petting is fine.");
        return settle(5);
      }
      command(what);
    },
    rename(name) {
      life.name = name.trim().slice(0, 16);
      saveLife();
      if (!life.name) return;
      happyUntil = now + 2500;
      note(`Now answering to ${life.name}. Sometimes.`);
      award("named");
      say(`${who()}. i like it.`);
    },
    page(path) {
      if (path === pathname) return;
      pathname = path;
      nextChatter = performance.now() + 2500;
      if (ledge) hopDown();
    },
    destroy() {
      saveLife();
      leaving?.();
      cancelAnimationFrame(frame);
      window.removeEventListener("cat:fish", onFish);
      timers.forEach(clearTimeout);
      themeWatch.disconnect();
      prints.forEach((p) => p.remove());
      hit.removeEventListener("pointerdown", onDown);
      hit.removeEventListener("pointermove", onDrag);
      hit.removeEventListener("pointerup", onUp);
      hit.removeEventListener("pointercancel", onUp);
      hit.removeEventListener("click", onClick);
      hit.removeEventListener("contextmenu", onMenu);
      hit.removeEventListener("pointerenter", onEnter);
      toyButton.removeEventListener("click", openMenu);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("cat:do", onDo);
      window.removeEventListener("open-terminal", onTerminal);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    },
  };
}
