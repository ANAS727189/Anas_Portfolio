// The cat being a cat on the internet: our own takes, in our own drawing.
import type { Kit, Step } from "./kit";
import { meow } from "./meow";

export const MOODS = [
  ["glass", "🥛", "Glass"],
  ["fits", "📦", "I fits"],
  ["loaf9", "🍞", "Loaf"],
  ["zoomies", "💨", "3 AM"],
  ["please", "🥺", "Please"],
  ["huh", "❓", "Huh?"],
  ["shades", "🕶️", "Cool"],
  ["keys", "⌨️", "Typing"],
  ["void", "🕳️", "Void"],
  ["scream", "📢", "Scream"],
] as const;
export type MoodId = (typeof MOODS)[number][0];

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const between = (a: number, b: number) => a + Math.random() * (b - a);

export function mood(k: Kit, id: MoodId) {
  // Somewhere with room on both sides.
  const stage = () => clamp(k.x + (k.x > k.vw / 2 ? -1 : 1) * between(60, 160), k.minX() + 30, k.maxX() - 30);
  /** Sits and looks you straight in the eye. */
  const stare: Step = () => {
    k.watch = { x: k.x + k.dir * k.unit * 25, y: k.y - k.unit * 52 };
    return true;
  };
  const sitFor = (seconds: number, each: (t: number, dt: number) => void): Step => (dt, t) => {
    k.be("sit");
    stare(dt, t);
    each(t, dt);
    return t > seconds;
  };
  const once = (t: number, dt: number, at: number) => t >= at && t - dt < at;
  const routine = (...steps: Step[]) => {
    // Sit-and-stare acts first find a spot with nothing tappable underneath.
    let spot: number | null = null;
    const first: Step[] = ["glass", "fits", "keys", "zoomies"].includes(id) ? [] : [(dt) => k.drive(dt, (spot ??= k.clearSpot()), 200)];
    k.run(id, ...first, ...steps, k.act(() => (k.mood = null)), k.hold("sit", 1));
    k.onLeave(() => (k.mood = null));
  };

  switch (id) {
    case "glass": {
      const side = k.x > k.vw / 2 ? -1 : 1;
      const gx = clamp(k.x + side * between(150, 220), 90, k.vw - 90);
      const top = () => k.floor() - k.unit * 27;
      let slide = 0;
      let fall = 0;
      let spin = 0;
      let drop = 0;
      let broke = false;
      const set = () => {
        k.put("shelf", gx, k.floor() + 2, 0, side);
        if (!broke) k.put("glass", gx + side * slide, top() + 2 + fall, spin);
      };
      routine(
        (dt) => {
          set();
          const there = k.drive(dt, gx - side * k.unit * 48, 150);
          if (there) k.dir = side;
          return there;
        },
        (dt, t) => {
          set();
          // A nudge, a look at you, a bigger nudge, another look.
          const beat = t % 1.7;
          const pushing = t > 0.6 && beat > 0.9 && beat < 1.35;
          k.be(pushing ? "swat" : "sit");
          if (pushing) slide += dt * (t > 3.4 ? 46 : 17);
          else stare(dt, t);
          k.mood = pushing ? null : { tilt: -0.08 };
          return slide > 27 || t > 7;
        },
        (dt, t) => {
          set();
          k.be("sit");
          stare(dt, t);
          if (!broke) {
            drop += 900 * dt;
            fall += drop * dt;
            spin += side * 260 * dt;
            if (top() + fall >= k.floor()) {
              broke = true;
              k.hide("glass");
              k.put("shards", gx + side * (slide + 10), k.floor() + 3);
              k.say("gravity works. checked.", 2600);
              k.reward({ fun: 30 }, "Tested gravity with a glass. Still on.");
            }
          } else k.put("shards", gx + side * (slide + 10), k.floor() + 3);
          return t > 3.4;
        },
        k.act(() => k.hide("shelf", "glass", "shards"))
      );
      return;
    }
    case "fits": {
      const bx = stage();
      const show = () => k.put("tiny", bx, k.floor() + 3);
      routine(
        (dt) => {
          show();
          return k.drive(dt, bx + (k.x < bx ? -1 : 1) * k.W * 0.8, 170);
        },
        (_, t) => {
          show();
          k.face(bx);
          k.be("crouch");
          return t > 0.9;
        },
        k.leap(() => ({ x: bx, y: k.floor() - 4 }), 50),
        (dt, t) => {
          show();
          k.be("loaf");
          stare(dt, t);
          if (once(t, dt, 0.05)) k.effect("cat-boxed");
          if (once(t, dt, 1)) k.say("i fit. don't argue.", 2600);
          return t > 5;
        },
        k.leap(() => ({ x: clamp(bx - 100, k.minX(), k.maxX()), y: k.floor() }), 46),
        k.act(() => {
          k.hide("tiny");
          k.reward({ fun: 15 }, "Fit into a box several sizes too small.");
        })
      );
      return;
    }
    case "loaf9":
      routine((dt, t) => {
        k.be("loaf");
        stare(dt, t);
        k.mood = { mouth: 0 };
        if (once(t, dt, 0.6)) k.effect("cat-bread");
        if (once(t, dt, 0.7)) k.say("proofing… 40%", 1300);
        if (once(t, dt, 2.2)) k.say("proofing… 80%", 1300);
        if (once(t, dt, 3.8)) {
          k.say("loaf complete. ding.", 2400);
          k.float("♨", "#f59e0b", 3);
        }
        return t > 6.5;
      });
      return;
    case "zoomies": {
      const left = () => k.minX();
      const right = () => k.maxX();
      routine(
        (dt, t) => {
          k.be("crouch");
          stare(dt, t);
          k.mood = { eyes: "void" };
          if (once(t, dt, 0.05)) k.say("it is 3 AM somewhere.", 1600);
          return t > 1.2;
        },
        k.act(() => (k.watch = null)),
        k.go(left, 520),
        k.leap(() => ({ x: k.minX() + 90, y: k.floor() }), 130),
        k.go(right, 520),
        k.leap(() => ({ x: k.maxX() - 120, y: k.floor() }), 90),
        k.act(() => k.effect("cat-spin")),
        k.go(left, 560),
        k.go(() => k.vw / 2, 480),
        sitFor(3, (t, dt) => {
          k.mood = null;
          if (once(t, dt, 0.8)) k.say("that never happened.", 2200);
        })
      );
      return;
    }
    case "please":
      routine(
        sitFor(5.5, (t, dt) => {
          k.mood = { eyes: "beg", tilt: t > 2.5 ? 0.24 : 0.1 };
          if (once(t, dt, 0.8)) k.say("one fish. i never ask.", 2600);
          if (once(t, dt, 3.4)) k.float("♥", "#ec4899", 2);
        })
      );
      return;
    case "huh":
      routine(
        sitFor(4.6, (t, dt) => {
          k.mood = { tilt: t < 1.8 ? 0.55 : t < 3.4 ? -0.5 : 0 };
          if (once(t, dt, 0.3)) {
            k.say("huh?", 1400);
            k.float("?", "#3b82f6", 2);
          }
          if (once(t, dt, 2)) {
            k.say("HUH?", 1300);
            k.float("?", "#3b82f6", 3);
          }
        })
      );
      return;
    case "shades":
      routine(
        sitFor(5, (t, dt) => {
          k.mood = t > 0.6 ? { eyes: "shades", tilt: -0.1 } : null;
          if (once(t, dt, 1.8)) {
            k.say("too cool to fetch.", 2400);
            k.float("✦", "#facc15", 3);
          }
        })
      );
      return;
    case "keys": {
      const kx = clamp(k.x + (k.x > k.vw / 2 ? -1 : 1) * 170, 110, k.vw - 110);
      const show = () => k.put("keyboard", kx, k.floor() + 5);
      let side = 1;
      let text = "";
      let next = 0;
      routine(
        (dt) => {
          show();
          side = k.x < kx ? 1 : -1;
          return k.drive(dt, kx - side * 80, 160);
        },
        (dt, t) => {
          show();
          const there = k.drive(dt, kx + side * 80, 34);
          if (t > next && Math.abs(k.x - kx) < 75) {
            next = t + 0.2;
            const run = "asdfghjkl;,mnb"[Math.floor(Math.random() * 14)];
            text = (text + run.repeat(1 + Math.floor(Math.random() * 3))).slice(-22);
            k.say(text, 900);
          }
          return there || t > 9;
        },
        (dt, t) => {
          show();
          k.be("sit");
          stare(dt, t);
          if (once(t, dt, 0.4)) {
            k.say("sent to your boss.", 2400);
            k.reward({ fun: 20 }, "Wrote an email. No notes.");
          }
          return t > 3;
        },
        k.act(() => k.hide("keyboard"))
      );
      return;
    }
    case "void":
      routine(
        sitFor(6, (t, dt) => {
          k.mood = { eyes: "void" };
          if (once(t, dt, 1.6)) k.say("…", 1800);
          if (once(t, dt, 4)) k.say("it blinked first.", 2000);
        })
      );
      return;
    case "scream":
      routine(
        k.hold("stand", 0.5),
        (dt, t) => {
          k.be("stand");
          stare(dt, t);
          k.mood = { mouth: 1.5, tilt: -0.3 };
          if (once(t, dt, 0.02)) {
            meow();
            k.say("AAAAAAAAAAAA", 1900);
            k.effect("cat-shake");
          }
          if (once(t, dt, 0.9)) k.float("!", "#ef4444", 4);
          return t > 2;
        },
        sitFor(2.4, (t, dt) => {
          k.mood = null;
          if (once(t, dt, 0.7)) k.say("anyway.", 1500);
        })
      );
      return;
  }
}
