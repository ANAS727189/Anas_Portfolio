// The cat's mind and body: a weighted choice of things to do, a little physics, and the visitor's input.
// It writes transforms straight to the DOM, so nothing re-renders while the cat moves.
import { meow, purr } from "./meow";
import { DOOR_CLICKS, addAffection, readAffection, readPets, writePets } from "./pet";
import { AMBIENT, PET_LINES, linesFor } from "./lines";

type Toy = "yarn" | "fish" | "fly" | "mug" | "dot";
type Pose = "front" | "groom" | "yawn" | "held" | "walk" | "run" | "jump" | "crouch" | "stretch" | "swat" | "stand" | "loaf" | "sleep";
type Face = "open" | "shut" | "glad" | "wow";

/** One step of a plan. Returns true when finished. */
type Step = (dt: number, t: number) => boolean;

export type PetControls = {
  play: (what: "fish" | "yarn" | "laser") => void;
  page: (pathname: string) => void;
  destroy: () => void;
};

type Hooks = {
  openAdmin: () => void;
  openMenu: (menu: { x: number; y: number; hearts: number; laser: boolean }) => void;
};

const BUSY = "a[href], button, input, textarea, select, summary, label, [role=button], [role=link]";
const LEDGES = "main [class*='rounded'][class*='border'], main article, main [data-slot='card']";
const GRAVITY = 1900;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);

export function createPet(layer: HTMLElement, hooks: Hooks): PetControls {
  const $ = <E extends Element>(s: string) => layer.querySelector<E>(s)!;
  const body = $<HTMLElement>(".cat-body");
  const flip = $<HTMLElement>(".cat-flip");
  const bounce = $<HTMLElement>(".cat-bounce");
  const art = $<SVGSVGElement>(".cat-art");
  const hit = $<HTMLButtonElement>(".cat-hit");
  const toyButton = $<HTMLButtonElement>(".cat-toybtn");
  const bubble = $<HTMLElement>(".cat-bubble");
  const toys = Object.fromEntries(
    (["yarn", "fish", "fly", "mug", "dot"] as const).map((n) => [n, $<HTMLElement>(`[data-toy="${n}"]`)])
  ) as Record<Toy, HTMLElement>;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dark = () => document.documentElement.classList.contains("dark");

  let W = body.offsetWidth || 108;
  let H = body.offsetHeight || 90;
  let vw = layer.clientWidth;
  let vh = layer.clientHeight;
  const floor = () => vh - 4;
  const minX = () => W * 0.45;
  const maxX = () => vw - W * 0.45;

  // x is the middle of the cat, y its feet.
  let x = maxX() - 20;
  let y = floor();
  let dir = -1;
  let tilt = 0;
  let ledge: Element | null = null;
  let mode = "";
  let plan: Step[] = [];
  let stepTime = 0;
  let now = 0;
  let awakeUntil = 0;
  let happyUntil = 0;
  let lastInput = performance.now();
  let lastPet = 0;
  let pathname = window.location.pathname;
  let bubbleUntil = 0;
  let nextChatter = performance.now() + 3500;
  let pointer: { x: number; y: number; at: number } | null = null;
  let press: { id: number; x: number; y: number; dx: number; dy: number; moved: boolean; long: boolean; timer: number } | null = null;
  let frame = 0;
  let written = "";
  let shyCheck = 0;
  let laserUntil = 0;
  const timers = new Set<number>();

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const pose = (p: Pose, face: Face = p === "sleep" || p === "stretch" || p === "yawn" || p === "groom" ? "shut" : "open") => {
    if (art.dataset.pose !== p) art.dataset.pose = p;
    const f = now < happyUntil && p !== "held" ? "glad" : face;
    if (art.dataset.face !== f) art.dataset.face = f;
  };
  const face = (to: number) => {
    if (Math.abs(to - x) > 1) dir = to > x ? 1 : -1;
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
    nextChatter = performance.now() + rand(22000, 40000);
  };

  const float = (char: string, color: string) => {
    for (let i = 0; i < (char === "z" ? 1 : 3); i++) {
      const wrap = document.createElement("span");
      wrap.className = "cat-fx";
      wrap.setAttribute("aria-hidden", "true");
      wrap.style.transform = `translate(${x + rand(-22, 18) + (char === "z" ? dir * 24 : 0)}px, ${y - H * 0.85}px)`;
      const inner = wrap.appendChild(document.createElement("span"));
      inner.textContent = char;
      inner.style.color = color;
      inner.style.setProperty("--dx", `${rand(-14, 20)}px`);
      inner.style.animationDelay = `${i * 0.15}s`;
      layer.appendChild(wrap);
      later(() => wrap.remove(), 2200);
    }
  };

  const put = (name: Toy, tx: number, ty: number, turn = 0) => {
    const el = toys[name];
    el.style.display = "block";
    el.style.transform = `translate(${tx - el.clientWidth / 2}px, ${ty - el.clientHeight}px) rotate(${turn}deg)`;
  };
  const hide = (...names: Toy[]) => names.forEach((n) => (toys[n].style.display = "none"));

  /* ── steps ─────────────────────────────────────────────── */
  const hold =
    (p: Pose, seconds: number, f?: Face): Step =>
    (_, t) => {
      pose(p, f);
      return t >= seconds;
    };
  const go =
    (target: () => number, speed: number, p: Pose = "walk"): Step =>
    (dt) => {
      const to = clamp(target(), ledge ? ledge.getBoundingClientRect().left + 20 : -W, ledge ? ledge.getBoundingClientRect().right - 20 : vw + W);
      const d = to - x;
      if (Math.abs(d) <= speed * dt) {
        x = to;
        return true;
      }
      face(to);
      x += Math.sign(d) * speed * dt;
      pose(p);
      return false;
    };
  const leap = (target: () => { x: number; y: number }, arc = 60): Step => {
    let from = { x: 0, y: 0 };
    let to = from;
    let time = 0;
    return (_, t) => {
      if (!time) {
        from = { x, y };
        to = target();
        time = clamp(Math.hypot(to.x - from.x, to.y - from.y) / 520, 0.45, 0.85);
        face(to.x);
      }
      const k = Math.min(t / time, 1);
      x = from.x + (to.x - from.x) * k;
      y = from.y + (to.y - from.y) * k - 4 * arc * k * (1 - k);
      tilt = dir * clamp((to.y - from.y) * 0.05 + (k - 0.5) * 34, -24, 24);
      pose("jump");
      if (k < 1) return false;
      tilt = 0;
      effect("cat-squash");
      return true;
    };
  };
  const act =
    (fn: () => void): Step =>
    () => {
      fn();
      return true;
    };

  const run = (name: string, ...steps: Step[]) => {
    hide("fly", "mug", "fish", "yarn", "dot");
    laserUntil = 0;
    mode = name;
    plan = steps;
    stepTime = 0;
    tilt = 0;
    body.dataset.mode = name;
  };

  /* ── things to do ──────────────────────────────────────── */
  const somewhere = () => {
    const far = rand(minX(), maxX());
    return Math.abs(far - x) < 90 ? clamp(x + (x > vw / 2 ? -1 : 1) * rand(120, 280), minX(), maxX()) : far;
  };

  const findLedge = () => {
    const spot = document.querySelector("[data-cat-ledge]");
    const list = spot ? [spot] : Array.from(document.querySelectorAll(LEDGES));
    const fits = list.filter((el) => {
      const r = el.getBoundingClientRect();
      return (spot ? true : r.height >= 60) && r.width >= W * 1.3 && r.top > H + 70 && r.top < vh - H && r.left < vw - W && r.right > W;
    });
    return fits.length ? pick(fits) : null;
  };

  const perch = (el: Element) => {
    const at = () => {
      const r = el.getBoundingClientRect();
      return { x: clamp(x, Math.max(r.left + 30, minX()), Math.max(r.left + 30, Math.min(r.right - 30, maxX()))), y: r.top };
    };
    const below = at().x;
    const lost = el.hasAttribute("data-cat-ledge");
    run(
      "perch",
      go(() => below, lost ? 340 : 130, lost ? "run" : "walk"),
      hold("crouch", 0.7),
      leap(at, 70),
      act(() => {
        ledge = el;
        if (el.hasAttribute("data-cat-ledge")) {
          say("found it. nothing down there.", 3500);
          window.dispatchEvent(new CustomEvent("cat:arrived"));
        }
      }),
      hold("front", 2.5),
      go(() => x + rand(-160, 160), 60),
      hold(pick(["loaf", "groom", "front"] as const), rand(5, 9))
    );
  };

  const hopDown = () => {
    ledge = null;
    run("hop-down", hold("crouch", 0.35), leap(() => ({ x: clamp(x + dir * 90, minX(), maxX()), y: floor() }), 36), hold("front", 1));
  };

  const behaviours: Record<string, () => void> = {
    sit: () => run("sit", hold("front", rand(2.5, 5))),
    groom: () => run("groom", hold("groom", rand(3, 5))),
    yawn: () => run("yawn", hold("front", 0.4), hold("yawn", 1.6), hold("front", 1)),
    stretch: () => run("stretch", hold("stretch", 2.2), hold("front", 0.8)),
    loaf: () => run("loaf", hold("loaf", rand(6, 10))),
    sleep: () => run("sleep", hold("yawn", 1.2), hold("sleep", rand(9, 16))),
    walk: () => {
      const to = somewhere();
      run("walk", go(() => to, 70), hold("front", rand(0.8, 2)));
    },
    run: () => {
      const a = x > vw / 2 ? minX() : maxX();
      const b = somewhere();
      run("run", go(() => a, 360, "run"), hold("stand", 0.25), go(() => b, 360, "run"), hold("front", 1.5));
    },
    jump: () => run("jump", hold("crouch", 0.4), leap(() => ({ x: clamp(x + pick([-1, 1]) * rand(100, 220), minX(), maxX()), y: floor() }), 110), hold("front", 1)),
    pounce: () => {
      const to = somewhere();
      run("pounce", go(() => x + (to - x) * 0.55, 45, "crouch"), hold("crouch", 0.9), leap(() => ({ x: to, y: floor() }), 75), hold("swat", 0.8), hold("front", 1.2));
    },
    butterfly: () => {
      const home = somewhere();
      let fx = x < vw / 2 ? vw + 30 : -30;
      let fy = floor() - 130;
      const flutter = (t: number, tx: number, ty: number, dt: number) => {
        fx += (tx - fx) * Math.min(1, dt * 1.6) + Math.sin(t * 9) * 1.2;
        fy += (ty - fy) * Math.min(1, dt * 2) + Math.cos(t * 13) * 1.6;
        put("fly", fx, fy);
      };
      run(
        "butterfly",
        (dt, t) => {
          flutter(t, home + Math.sin(t * 1.7) * 110, floor() - 95 + Math.sin(t * 3) * 25, dt);
          const near = Math.abs(fx - x) < 40;
          if (!near) {
            face(fx);
            x = clamp(x + dir * 120 * dt, minX(), maxX());
          }
          pose(near ? "crouch" : "run");
          return t > 6;
        },
        leap(() => ({ x: clamp(fx, minX(), maxX()), y: floor() }), 100),
        (dt, t) => {
          flutter(t, fx + 40, -60, dt);
          pose("front", "wow");
          return t > 1.8;
        },
        act(() => hide("fly"))
      );
    },
    yarn: () => chaseYarn(clamp(x + pick([-1, 1]) * 220, 20, vw - 20), floor() - 120),
    knock: () => {
      const side = x > vw / 2 ? -1 : 1;
      const base = ledge ? ledge.getBoundingClientRect().top : floor();
      let mx = x + side * (W * 0.62);
      let my = base;
      let vy = -240;
      run(
        "knock",
        (_, t) => {
          put("mug", mx, my);
          face(mx);
          pose("stand");
          return t > 1.4;
        },
        hold("swat", 1),
        (dt, t) => {
          vy += GRAVITY * 0.55 * dt;
          mx += side * 110 * dt;
          my = Math.min(my + vy * dt, floor());
          const down = my >= floor();
          put("mug", mx, my, side * Math.min(t * 300, down ? 96 : 360));
          pose("front", t > 0.7 ? "glad" : "wow");
          if (t > 0.8 && t - dt <= 0.8) say("oops.", 1800);
          return t > 2.2;
        },
        act(() => hide("mug"))
      );
    },
    peek: () => {
      const left = x < vw / 2;
      const off = left ? -W : vw + W;
      const edge = left ? 6 : vw - 6;
      run(
        "peek",
        go(() => off, 220, "run"),
        hold("front", 0.7),
        (_, t) => {
          dir = left ? 1 : -1;
          x = off + (edge - off) * Math.min(t * 1.8, 1);
          tilt = dir * 38;
          pose("front");
          if (t > 1 && t - 0.05 <= 1) say("peek.", 1500);
          return t > 3.2;
        },
        go(() => (left ? minX() + 40 : maxX() - 40), 70)
      );
    },
    perch: () => {
      const el = findLedge();
      if (el) perch(el);
      else behaviours.walk();
    },
    stalk: () => {
      const target = () => clamp(pointer?.x ?? somewhere(), minX(), maxX());
      run(
        "stalk",
        go(() => target() - Math.sign(target() - x) * 130, 40, "crouch"),
        hold("crouch", 1.1),
        leap(() => ({ x: target(), y: floor() }), clamp(floor() - (pointer?.y ?? floor()), 60, 220)),
        hold("swat", 0.7),
        hold("front", 1.5)
      );
    },
  };

  function chaseYarn(bx: number, by: number) {
    let vx = (bx > x ? 1 : -1) * rand(120, 260);
    let vy = -200;
    let turn = 0;
    let hits = 0;
    const roll = (dt: number) => {
      vy += GRAVITY * 0.6 * dt;
      bx += vx * dt;
      by += vy * dt;
      if (by > floor()) {
        by = floor();
        vy = vy > 90 ? -vy * 0.55 : 0;
        vx *= 1 - 0.9 * dt;
      }
      if (bx < 16 || bx > vw - 16) {
        bx = clamp(bx, 16, vw - 16);
        vx = -vx;
      }
      turn += vx * dt * 3;
      put("yarn", bx, by, turn);
    };
    run(
      "yarn",
      (dt, t) => {
        roll(dt);
        const d = bx - x;
        if (Math.abs(d) > W * 0.42) {
          face(bx);
          x = clamp(x + dir * 230 * dt, minX(), maxX());
          pose("run");
        } else {
          face(bx);
          pose("swat");
          if (by > floor() - 30 && Math.abs(vx) < 90) {
            vx = (hits % 2 ? -dir : dir) * rand(180, 320);
            vy = -rand(180, 380);
            hits++;
          }
        }
        return hits >= 4 || t > 9;
      },
      (dt, t) => {
        roll(dt);
        pose("front", "glad");
        return t > 1.5;
      },
      act(() => hide("yarn"))
    );
  }

  function feed() {
    const fx = clamp(x + (x > vw / 2 ? -1 : 1) * rand(110, 200), 30, vw - 30);
    let fy = -20;
    let vy = 0;
    run(
      "feed",
      (dt) => {
        vy += GRAVITY * 0.5 * dt;
        fy = Math.min(fy + vy * dt, floor());
        put("fish", fx, fy, fy < floor() ? fy : 0);
        pose("front", "wow");
        return fy >= floor();
      },
      go(() => fx - (fx > x ? 1 : -1) * W * 0.36, 260, "run"),
      (_, t) => {
        put("fish", fx, fy, Math.sin(t * 30) * 10);
        face(fx);
        pose("crouch", "shut");
        return t > 1.4;
      },
      act(() => {
        hide("fish");
        happyUntil = now + 3000;
        addAffection(8);
        say(pick(["nom.", "more fish. always more.", "acceptable."]));
        float("♥", "#ec4899");
      }),
      hold("groom", 2.5)
    );
  }

  function laser() {
    run("laser", (dt, t) => {
      const tx = clamp(pointer?.x ?? vw / 2, 8, vw - 8);
      const ty = clamp(pointer?.y ?? floor() - 10, 8, floor());
      put("dot", tx, ty + 5);
      const d = tx - x;
      if (Math.abs(d) > 30) {
        face(tx);
        x = clamp(x + dir * Math.min(330, Math.abs(d) * 5) * dt, minX(), maxX());
        if (y >= floor()) pose("run");
      } else if (ty < floor() - H && y >= floor()) {
        plan.splice(0, 1, leap(() => ({ x: clamp(tx, minX(), maxX()), y: floor() }), clamp(floor() - ty, 50, 260)), ...plan);
        stepTime = 0;
      } else pose("swat");
      return t > 14 || now > laserUntil;
    });
    laserUntil = now + 14000;
  }

  const sleepy = () => now > awakeUntil && (dark() || performance.now() - lastInput > 180000);

  function choose() {
    if (ledge) return hopDown();
    if (motion.matches) return run("rest", hold(sleepy() ? "sleep" : pick(["front", "loaf"] as const), 20));
    if (sleepy()) return run("sleep", hold("sleep", 12));
    if (x < minX() || x > maxX()) return run("return", go(() => clamp(x, minX() + 30, maxX() - 30), 120), hold("front", 1));
    if (document.querySelector("[data-cat-ledge]") && mode !== "perch" && mode !== "hop-down") {
      const el = findLedge();
      if (el) return perch(el);
    }
    const near = pointer && performance.now() - pointer.at < 4000 && pointer.y > vh - 300;
    const love = readAffection() / 100;
    const weights: [string, number][] = [
      ["walk", 20],
      ["run", 7],
      ["jump", 6],
      ["pounce", 8],
      ["sit", 8],
      ["groom", 8],
      ["yawn", 4],
      ["stretch", 6],
      ["loaf", 6],
      ["sleep", 3],
      ["butterfly", 7],
      ["yarn", 5 + love * 5],
      ["knock", 4],
      ["peek", 5],
      ["perch", 10],
      ["stalk", near ? 30 : 0],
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
  const settle = (seconds: number) => run("petted", hold("front", seconds));

  function pet() {
    const t = performance.now();
    const double = t - lastPet < 320;
    lastPet = t;
    const asleep = art.dataset.pose === "sleep";
    if (asleep) purr();
    else meow();
    const next = readPets() + 1;
    if (next > DOOR_CLICKS) return; // the door is already opening
    writePets(next);
    addAffection(2);
    awakeUntil = now + 40000;
    happyUntil = now + 2500;
    if (y < floor() && !ledge) y = floor();
    settle(4);
    pose("front");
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
    awakeUntil = now + 40000;
    settle(8);
    hooks.openMenu({
      x: clamp(x - 84, 8, vw - 176),
      y: clamp(y - H - 140, 8, vh - 150),
      hearts: Math.round(readAffection() / 20),
      laser: window.matchMedia("(hover: hover)").matches && !motion.matches,
    });
  };

  /* ── input ─────────────────────────────────────────────── */
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    hit.setPointerCapture(e.pointerId);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: x - e.clientX, dy: y - e.clientY, moved: false, long: false, timer: 0 };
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
        pose("held", "wow");
        tilt *= 0.86;
        return false;
      });
      body.classList.add("cat-held");
      say(pick(["hey!", "put me down.", "wheee"]), 1600);
    }
    const nx = clamp(e.clientX, minX(), maxX());
    tilt = clamp(tilt + (nx - x) * 0.5, -26, 26);
    x = nx;
    // Held by the scruff: the body hangs under the finger.
    y = clamp(e.clientY + H * 0.75, H, floor());
  };
  const fall = () => {
    let vy = 0;
    let bounced = false;
    run(
      "fall",
      (dt) => {
        if (motion.matches) {
          y = floor();
          return true;
        }
        vy += GRAVITY * dt;
        y += vy * dt;
        tilt *= 0.9;
        pose("jump", "wow");
        if (y < floor()) return false;
        y = floor();
        if (!bounced && vy > 420) {
          bounced = true;
          vy = -vy * 0.3;
          effect("cat-squash");
          return false;
        }
        effect("cat-squash");
        return true;
      },
      hold("front", 2)
    );
  };
  const onUp = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    clearTimeout(press.timer);
    const { moved, long } = press;
    press = null;
    body.classList.remove("cat-held");
    if (moved) fall();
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
    if (e.pointerType === "mouse" && !["held", "laser", "feed", "petted", "sleep", "fall", "peek"].includes(mode) && (ledge || y >= floor() - 1)) settle(2.5);
  };

  const onMove = (e: PointerEvent) => {
    lastInput = performance.now();
    pointer = { x: e.clientX, y: e.clientY, at: lastInput };
    if (e.pointerType !== "mouse" || motion.matches) return;
    const dx = e.clientX - x;
    const dy = e.clientY - (y - H * 0.6);
    const far = Math.max(Math.hypot(dx, dy), 1);
    art.style.setProperty("--look-x", `${((dx / far) * 2.4 * dir).toFixed(1)}px`);
    art.style.setProperty("--look-y", `${((dy / far) * 1.8).toFixed(1)}px`);
  };
  const onActivity = () => (lastInput = performance.now());

  let lastScroll = { y: window.scrollY, at: 0, startled: -Infinity };
  const onScroll = () => {
    const t = performance.now();
    lastInput = t;
    const speed = Math.abs(window.scrollY - lastScroll.y) / clamp(t - lastScroll.at, 16, 100);
    lastScroll = { ...lastScroll, y: window.scrollY, at: t };
    if (speed < 3.5 || t - lastScroll.startled < 9000 || motion.matches || press || sleepy() || y < floor()) return;
    lastScroll.startled = t;
    run("startled", leap(() => ({ x, y: floor() }), 70), hold("front", 1.2, "wow"));
    say("whoa, slow down.", 1800);
  };

  const themeWatch = new MutationObserver(() => {
    const isDark = dark();
    if (isDark === wasDark) return;
    wasDark = isDark;
    if (press) return;
    ledge = null;
    y = floor();
    if (isDark) {
      awakeUntil = 0;
      run("dusk", hold("front", 0.6, "wow"), hold("yawn", 1.6), hold("stretch", 1.4), hold("sleep", 10));
      say("lights out? nap time.", 2400);
    } else {
      awakeUntil = now + 10000;
      run("dawn", hold("front", 0.8, "shut"), hold("yawn", 1.2), hold("stretch", 1.6), hold("front", 1));
      say("morning already?", 2400);
    }
  });
  let wasDark = dark();
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const resize = () => {
    W = body.offsetWidth || W;
    H = body.offsetHeight || H;
    vw = layer.clientWidth;
    vh = layer.clientHeight;
    x = clamp(x, minX(), maxX());
    if (!ledge) y = floor();
  };

  /** Fades and lets clicks through while a link or control is underneath. */
  const checkShy = () => {
    const busy =
      !press &&
      [-0.24, 0, 0.24].some((dx) =>
        [0.12, 0.42, 0.68].some((dy) =>
          document
            .elementsFromPoint(clamp(x + dx * W, 0, vw - 1), clamp(y - dy * H, 0, vh - 1))
            .some((el) => !layer.contains(el) && el.closest(BUSY))
        )
      );
    body.classList.toggle("cat-shy", busy);
    // Never settle down on top of a link: move along.
    if (busy && ["sit", "loaf", "groom", "sleep", "rest"].includes(mode) && !motion.matches && !ledge) {
      for (let i = 0; i < 8; i++) {
        const to = rand(minX(), maxX());
        const clear = !document.elementsFromPoint(to, floor() - H * 0.3).some((el) => !layer.contains(el) && el.closest(BUSY));
        if (!clear) continue;
        const next = mode === "sleep" ? "sleep" : "front";
        run("move", go(() => to, 90), hold(next, 8));
        break;
      }
    }
  };

  const tick = (time: number) => {
    frame = requestAnimationFrame(tick);
    const t = time / 1000;
    const dt = now ? Math.min(t - now, 0.05) : 0.016;
    now = t;

    if (ledge) {
      const r = ledge.getBoundingClientRect();
      if (!ledge.isConnected || r.top < H * 0.6 || r.top > vh - 10 || x < r.left - 10 || x > r.right + 10) {
        ledge = null;
        fall();
      } else y = r.top;
    }

    if (!plan.length) choose();
    stepTime += dt;
    if (plan[0]?.(dt, stepTime)) {
      plan.shift();
      stepTime = 0;
    }
    if (mode !== "laser" && laserUntil) laserUntil = 0;

    const ms = performance.now();
    if (art.dataset.pose === "sleep" && !motion.matches && ms > nextZ) {
      nextZ = ms + 1100;
      float("z", "#9ca3af");
    }
    if (bubbleUntil && ms > bubbleUntil) {
      bubbleUntil = 0;
      bubble.style.visibility = "hidden";
      bubble.textContent = "";
    } else if (!bubbleUntil && ms > nextChatter && !sleepy() && !press) {
      say(pick(Math.random() < 0.7 ? linesFor(pathname) : AMBIENT), 3200);
    }
    if (ms > shyCheck) {
      shyCheck = ms + 220;
      checkShy();
    }

    const at = `translate3d(${(x - W / 2).toFixed(1)}px, ${(y - H * 0.95).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
    if (at !== written) {
      written = at;
      body.style.transform = at;
      body.style.visibility = "visible";
    }
    // Only the profile and jumping poses have a direction.
    const mirror = dir < 0 ? "scaleX(-1)" : "";
    if (flip.style.transform !== mirror) flip.style.transform = mirror;
    if (bubbleUntil) {
      const bw = bubble.offsetWidth;
      const by = y - H - bubble.offsetHeight;
      bubble.style.transform = `translate(${clamp(x - bw / 2, 6, Math.max(6, vw - bw - 6))}px, ${clamp(by, 6, vh)}px)`;
    }
  };
  let nextZ = 0;

  const onVisibility = () => {
    cancelAnimationFrame(frame);
    layer.classList.toggle("cat-paused", document.hidden);
    now = 0;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  };
  const onMotion = () => {
    ledge = null;
    y = floor();
    x = clamp(x, minX(), maxX());
    plan = [];
  };
  // Lets a behaviour be asked for by name (handy for trying them out).
  const onDo = (e: Event) => {
    const name = (e as CustomEvent<string>).detail;
    if (motion.matches || !Object.hasOwn(behaviours, name)) return;
    ledge = null;
    y = floor();
    awakeUntil = now + 20000;
    behaviours[name]();
  };

  hit.addEventListener("pointerdown", onDown);
  hit.addEventListener("pointermove", onDrag);
  hit.addEventListener("pointerup", onUp);
  hit.addEventListener("pointercancel", onUp);
  hit.addEventListener("click", onClick);
  hit.addEventListener("contextmenu", onMenu);
  hit.addEventListener("pointerenter", onEnter);
  toyButton.addEventListener("click", openMenu);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onActivity, { passive: true });
  window.addEventListener("keydown", onActivity);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("cat:do", onDo);
  document.addEventListener("visibilitychange", onVisibility);
  motion.addEventListener("change", onMotion);

  // Walks in from the side (or is simply there when motion is reduced).
  if (!motion.matches && !dark() && !document.querySelector("[data-cat-ledge]")) {
    x = vw + W / 2;
    run("enter", go(() => maxX() - 40, 110), hold("front", 1.5));
  }
  frame = requestAnimationFrame(tick);

  return {
    play(what) {
      awakeUntil = now + 40000;
      addAffection(2);
      ledge = null;
      y = floor();
      if (motion.matches) {
        // No chasing: the treat simply happens.
        happyUntil = now + 3000;
        say(what === "fish" ? "nom." : "maybe later. petting is fine.");
        return settle(5);
      }
      if (what === "fish") feed();
      else if (what === "laser") laser();
      else chaseYarn(clamp(x + (x > vw / 2 ? -1 : 1) * 200, 20, vw - 20), floor() - 160);
    },
    page(path) {
      if (path === pathname) return;
      pathname = path;
      nextChatter = performance.now() + 2500;
      if (ledge) hopDown();
    },
    destroy() {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      themeWatch.disconnect();
      hit.removeEventListener("pointerdown", onDown);
      hit.removeEventListener("pointermove", onDrag);
      hit.removeEventListener("pointerup", onUp);
      hit.removeEventListener("pointercancel", onUp);
      hit.removeEventListener("click", onClick);
      hit.removeEventListener("contextmenu", onMenu);
      hit.removeEventListener("pointerenter", onEnter);
      toyButton.removeEventListener("click", openMenu);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("cat:do", onDo);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    },
  };
}
