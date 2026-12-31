// What the cat does about whatever is dangling off the navbar.
import type { Kit, Step } from "./kit";
import type { CatchId, Line } from "./pond";
import { meow } from "./meow";

const G = 1700;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
// Roughly how far below the hook the middle of each catch is.
const BELLY: Record<CatchId, number> = { minnow: 18, chonk: 30, puffer: 26, golden: 24, gator: 36, octopus: 30, boot: 40, duck: 32, bottle: 36 };
const FISH: CatchId[] = ["minnow", "chonk", "golden"];

type Phase = "notice" | "approach" | "wiggle" | "jump" | "hang" | "fall" | "eat" | "flee" | "sniff" | "swat" | "after" | "watch";

export function goFishing(k: Kit, line: Line, sleeping: boolean) {
  const id = line.id;
  const scale = k.vw < 640 ? 1 : 1.3;
  const belly = () => ({ x: line.x, y: line.y + BELLY[id] * scale });
  let phase: Phase = "notice";
  let t = 0;
  let vx = 0;
  let vy = 0;
  let tries = 0;
  let swats = 0;
  let after = 1.6;
  let afterAct: "sit" | "groom" | "loaf" = "sit";
  let mine = false; // the catch came home with the cat
  let bites = 0;

  const to = (next: Phase) => {
    phase = next;
    t = 0;
  };
  const done = (seconds: number, act: "sit" | "groom" | "loaf" = "sit") => {
    after = seconds;
    afterAct = act;
    to("after");
  };
  const letGo = () => {
    line.weight = 0;
  };
  /** A ballistic jump of our own, so the line can be met in mid-air. */
  const jump = (rise: number, sideways: number) => {
    vy = -Math.sqrt(2 * G * rise);
    vx = sideways;
    to("jump");
  };
  const fly = (dt: number) => {
    vy += G * dt;
    k.x = clamp(k.x + vx * dt, k.minX(), k.maxX());
    k.y += vy * dt;
    k.vy = vy;
    k.be("air");
    if (k.y < k.floor() || vy < 0) return false;
    k.y = k.floor();
    k.land(vy);
    k.vy = vy = vx = 0;
    return true;
  };
  const headAt = () => ({ x: k.x + k.dir * k.unit * 30, y: k.y - k.unit * 52 });
  const carry = (size: number) => {
    const h = headAt();
    line.carried = { x: h.x + k.dir * k.unit * 8, y: h.y + k.unit * 12, turn: -k.dir * 82, flip: 1, size };
  };
  /** How far to the side of the catch the cat stands to get at it. */
  const spot = (reach: number) => clamp(line.x - (line.x >= k.x ? 1 : -1) * reach * k.unit, k.minX(), k.maxX());

  const step: Step = (dt) => {
    t += dt;
    const at = belly();
    if (!line.carried && !line.eaten) k.watch = at;

    // The line is going and we have nothing on it.
    if (line.reeling && !mine && ["notice", "approach", "wiggle", "sniff", "swat", "watch"].includes(phase)) {
      k.say(id === "gator" || id === "boot" ? "good riddance." : "hey. that was mine.", 2200);
      done(1.8);
    }

    switch (phase) {
      case "notice":
        if (sleeping && t < 1.3) {
          k.be("yawn");
          if (t < dt * 2) k.say("…is that fish?", 1500);
          return false;
        }
        k.be("stand");
        k.face(at.x);
        if (t > 0.55 + (sleeping ? 1.3 : 0)) to("approach");
        return false;

      case "approach": {
        const slow = id === "gator" || id === "boot";
        const reach = id === "gator" ? 92 : id === "boot" || id === "duck" || id === "bottle" ? 46 : 36;
        const there = k.drive(dt, spot(reach), slow ? 100 : 340, id === "gator");
        if ((there && line.y > 0 && t > 0.4) || t > 5) {
          k.v = 0;
          to(id === "boot" ? "sniff" : id === "duck" || id === "bottle" ? "swat" : "wiggle");
        }
        return false;
      }

      case "wiggle":
        k.be("crouch");
        k.face(at.x);
        if (Math.abs(at.x - k.x) > k.W * (id === "gator" ? 1.5 : 0.9)) to("approach");
        else if (id === "gator" && t > 1.15) {
          line.cue = "snap";
          to("watch");
        } else if (id !== "gator" && t > (tries ? 0.55 : 0.85)) {
          const rise = clamp(k.floor() - (at.y + k.unit * 62), 34, 260);
          const air = Math.sqrt((2 * rise) / G);
          const miss = id === "golden" && !tries ? k.dir * 40 : 0;
          jump(rise, (at.x + miss - k.dir * k.unit * 26 - k.x) / air);
        }
        return false;

      case "watch": // the alligator has made its point
        k.be("stand");
        if (t > 0.3) {
          k.say("NOPE.", 1500);
          k.float("!", "#ef4444", 3);
          meow();
          k.effect("cat-shake");
          const away = at.x > k.x ? -1 : 1;
          k.dir = away;
          jump(150, away * 160);
          to("flee");
        }
        return false;

      case "flee": {
        if (tries === 0) {
          if (fly(dt)) tries = 1;
          return false;
        }
        const edge = k.x < at.x ? k.minX() : k.maxX();
        if (tries === 1) {
          if (k.drive(dt, edge, 430) || t > 5) {
            tries = 2;
            t = 0;
          }
          return false;
        }
        k.be("crouch");
        k.face(at.x);
        if (t > 2.4) {
          k.say("we don't talk about that one.", 2600);
          k.reward({ energy: -8, fun: 15 }, "Met an alligator. Left immediately.");
          done(2);
        }
        return false;
      }

      case "sniff":
        k.face(at.x);
        if (t < 1.6) {
          k.be("eat");
          return false;
        }
        k.be("sit");
        k.mood = { tilt: 0.32 };
        if (t - dt < 1.6) k.say("that's footwear.", 2000);
        if (t > 3.4) {
          k.mood = null;
          k.dir = at.x > k.x ? -1 : 1; // turns its back on it
          k.watch = null;
          k.reward({ fun: 4 }, "Was offered a boot.");
          done(2.2, "groom");
        }
        return false;

      case "swat": {
        k.face(at.x);
        if (Math.abs(at.x - k.x) > k.W * 0.95) {
          to("approach");
          return false;
        }
        const beat = t % 1.1;
        k.be(beat < 0.4 ? "swat" : "sit");
        if (t > 0.3 && Math.floor(t / 1.1) >= swats && beat > 0.14) {
          swats++;
          line.kick = { x: k.dir * 340, y: -150 };
          if (id === "duck") {
            line.cue = "squeak";
            k.float("♪", "#f59e0b", 2);
            if (swats === 1) k.effect("cat-hop");
            k.say(["squeak?", "it SQUEAKED.", "again. again."][swats - 1] ?? "squeak.", 900);
          } else if (swats === 2) {
            line.cue = "pop";
            k.effect("cat-hop");
            k.say("pop!", 900);
          }
        }
        if (swats >= 3 && beat > 0.5) {
          k.reward({ fun: 22, bond: 2 }, id === "duck" ? "Fought a rubber duck. It squeaked first." : "Opened a letter. It was about tuna.");
          if (id === "bottle") k.say("the note says: “send tuna.”", 3400);
          else k.say("new best friend.", 2200);
          k.mood = { tilt: 0.3 };
          done(3);
        }
        return false;
      }

      case "jump": {
        const landed = fly(dt);
        // Top of the arc: is anything within reach?
        if (vy >= -60 && !line.reeling && !mine) {
          const paw = { x: k.x + k.dir * k.unit * 26, y: k.y - k.unit * 66 };
          if (Math.hypot(paw.x - at.x, paw.y - at.y) < 74) {
            if (id === "puffer") {
              line.cue = "puff";
              line.kick = { x: k.dir * 260, y: -200 };
              k.say("SPIKY.", 1500);
              k.float("✦", "#ef4444", 4);
              k.effect("cat-spin");
              vx = -k.dir * 240;
              vy = -300;
              mine = true; // stops a second grab
              to("fall");
              return false;
            }
            k.vy = 0;
            vy = vx = 0;
            if (id === "octopus") line.cue = "wrap";
            if (id === "minnow") {
              mine = true;
              carry(0.9);
              to("fall");
              return false;
            }
            meow();
            to("hang");
            return false;
          }
          if (vy > 0 && tries === 0) {
            tries = 1;
            line.kick = { x: k.dir * 300, y: -120 };
            k.say(id === "golden" ? "so close." : "slippery.", 1400);
          }
        }
        if (landed) {
          if (mine) to("fall");
          else if (++tries < 4) to("wiggle");
          else {
            k.say("lower. i'm begging.", 2200);
            done(2.5);
          }
        }
        return false;
      }

      case "hang": {
        mine = true;
        line.weight = Math.min(1, line.weight + dt * 5);
        k.be("hang");
        // The octopus is wide, so the cat hangs off its lower arms where it can still be seen.
        const low = id === "octopus";
        k.x = clamp(at.x - k.dir * k.unit * (low ? 44 : 23), k.minX(), k.maxX());
        k.y = Math.min(k.floor(), at.y + k.unit * (low ? 108 : 80));
        k.watch = null;
        const long = id === "chonk" ? 2.8 : id === "golden" ? 2 : 1.6;
        if (id === "chonk" && t - dt < 0.9 && t >= 0.9) k.say("i am not letting go.", 1800);
        if (id === "octopus" && t - dt < 1.1 && t >= 1.1) {
          line.cue = "ink";
          k.effect("cat-inked");
          k.say("PFFT. ink.", 1800);
          letGo();
          mine = false;
          line.kick = { x: -k.dir * 200, y: -380 };
          vy = -120;
          vx = -k.dir * 110;
          tries = 9;
          to("fall");
          return false;
        }
        // Reeled up with the cat still on: hold tight until it is a long way up.
        const hoisted = line.reeling && (line.done || line.y < k.vh * 0.42 || t > 3.2);
        if (hoisted || (!line.reeling && t > long)) {
          letGo();
          vy = 0;
          vx = 0;
          if (FISH.includes(id)) carry(id === "chonk" ? 0.8 : 0.85);
          to("fall");
        }
        return false;
      }

      case "fall": {
        const landed = fly(dt);
        if (line.carried) carry(line.carried.size);
        if (!landed) return false;
        if (line.carried) to("eat");
        else if (id === "puffer") {
          k.say("i hope you're proud.", 2400);
          k.reward({ fun: 12, energy: -5 }, "Grabbed a balloon with needles in it.");
          done(3, "groom");
        } else if (id === "octopus") {
          k.reward({ fun: 18, energy: -8 }, "Lost an argument with an octopus.");
          k.effect("cat-shake cat-inked");
          done(3.5, "groom");
        } else done(1.5);
        return false;
      }

      case "eat": {
        k.be("eat");
        k.y = k.floor();
        k.watch = null;
        const long = id === "chonk" ? 3 : id === "minnow" ? 0.8 : 2.2;
        const left = 1 - t / long;
        const h = headAt();
        line.carried = { x: h.x + k.dir * k.unit * 6, y: h.y + k.unit * 14, turn: -k.dir * 90, flip: 1, size: Math.max(0.05, (id === "chonk" ? 0.8 : 0.85) * Math.sqrt(Math.max(left, 0))) };
        if (t > bites * 0.55) {
          bites++;
          k.float("·", "#94a3b8", 2);
        }
        if (left > 0) return false;
        line.eaten = true;
        line.carried = null;
        k.happy(3500);
        k.float("♥", "#ec4899", id === "golden" ? 7 : 3);
        k.say(id === "minnow" ? "that was a snack. next." : id === "chonk" ? "food coma. goodnight." : "that was the fancy one.", 2800);
        k.reward(
          { food: id === "chonk" ? 45 : id === "golden" ? 30 : 8, fun: 20, bond: id === "golden" ? 9 : 3 },
          id === "golden" ? "Ate a golden fish. Feel expensive." : id === "chonk" ? "Ate a fish bigger than my plans." : "Caught a small fish off your face."
        );
        done(id === "chonk" ? 4 : 2, id === "chonk" ? "loaf" : "groom");
        return false;
      }

      default:
        letGo();
        k.watch = null;
        k.y = k.floor();
        k.be(t < 0.6 ? "sit" : afterAct);
        return t > after;
    }
  };

  k.run("fish", step);
  k.onLeave(() => {
    letGo();
    if (line.carried) {
      line.carried = null;
      line.eaten = true;
    }
  });
}
