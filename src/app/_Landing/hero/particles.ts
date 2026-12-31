// Canvas particle field for the hero: it spells the name, then re-forms into the system graph.
// Everything lives in typed arrays; neighbour links use a spatial grid.

export type Point = [number, number];

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Graph {
  cards: (Box & { r: number })[];
  circle: { x: number; y: number; r: number };
  wires: { points: Point[]; request: boolean }[];
}

// 0-5: name gradient, 6: project wire, 7: request wire, 8: background dust.
const NAME_SHADES = 6;
const WIRE = 6;
const REQUEST = 7;
const DUST = 8;
const PALETTES = {
  dark: ["#8fb1ff", "#8abeff", "#85ccf5", "#81d9e4", "#7fe2d3", "#7ee8c6", "#5b93ff", "#ffd24a", "#64748b"],
  light: ["#3b4fd8", "#2f62d6", "#2374c8", "#1684ad", "#0d8f91", "#0b9272", "#2563eb", "#c27803", "#94a3b8"],
};

const STEP = 1000 / 60;

/** Position at `t` (0..1) along a polyline, by length. */
export function along(points: Point[], t: number): Point {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  let left = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len && len > 0) return [ax + ((bx - ax) * left) / len, ay + ((by - ay) * left) / len];
    left -= len;
  }
  return points[points.length - 1];
}

export class ParticleField {
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private count = 0;
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private tx = new Float32Array(0);
  private ty = new Float32Array(0);
  private hold = new Float32Array(0); // ms to drift before heading to the new target
  private tone = new Uint8Array(0);
  private wire = new Int8Array(0); // wire index this particle flows along, or -1
  private phase = new Float32Array(0);
  private next = new Int32Array(0);
  private head = new Int32Array(0);
  private name: { x: Float32Array; y: Float32Array; tone: Uint8Array; gap: number } | null = null;
  private graph: Graph | null = null;
  private wireTables: Float32Array[] = [];
  private pointer = { x: -1e4, y: -1e4, until: 0 };
  private raf = 0;
  private last = 0;
  private acc = 0;
  private visible = true;
  private palette = PALETTES.light;
  private still = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  }

  setTheme(dark: boolean) {
    this.palette = dark ? PALETTES.dark : PALETTES.light;
    this.draw();
  }

  setStill(still: boolean) {
    this.still = still;
    if (still) {
      this.snap();
      this.draw();
    }
    this.wake();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.wake();
    else this.stop();
  }

  resize(width: number, height: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Rasterise `text` inside `box` and remember one target per lit grid cell. */
  setName(text: string, box: Box, font: string) {
    const off = document.createElement("canvas");
    const w = Math.max(1, Math.round(box.w));
    const h = Math.max(1, Math.round(box.h));
    off.width = w;
    off.height = h;
    const g = off.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    g.font = `800 100px ${font}`;
    const m = g.measureText(text);
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width;
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
    // Letters are spaced out a little so the dots of neighbours never merge.
    const track = 0.06 * 100;
    const scale = Math.min((w * 0.94) / (inkW + track * (text.length - 1)), (h * 0.94) / inkH);
    g.font = `800 ${100 * scale}px ${font}`;
    g.letterSpacing = `${track * scale}px`;
    const fit = g.measureText(text);
    const textW = fit.actualBoundingBoxLeft + fit.actualBoundingBoxRight - track * scale;
    const textH = fit.actualBoundingBoxAscent + fit.actualBoundingBoxDescent;
    g.fillText(text, (w - textW) / 2 + fit.actualBoundingBoxLeft, (h - textH) / 2 + fit.actualBoundingBoxAscent);
    const data = g.getImageData(0, 0, w, h).data;

    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) lit++;
    const budget = this.width < 640 ? 650 : this.width < 900 ? 900 : 1300;
    const gap = Math.max(4, Math.sqrt(lit / budget));
    const xs: number[] = [];
    const ys: number[] = [];
    for (let py = gap / 2; py < h; py += gap) {
      for (let px = gap / 2; px < w; px += gap) {
        if (data[(Math.floor(py) * w + Math.floor(px)) * 4 + 3] > 128) {
          // A little jitter so it reads as a network, not a dot matrix.
          xs.push(box.x + px + (Math.random() - 0.5) * gap * 0.45);
          ys.push(box.y + py + (Math.random() - 0.5) * gap * 0.45);
        }
      }
    }
    const left = box.x + (w - textW) / 2;
    const tone = Uint8Array.from(xs, (px) =>
      Math.min(NAME_SHADES - 1, Math.max(0, Math.floor(((px - left) / textW) * NAME_SHADES))),
    );
    this.name = { x: Float32Array.from(xs), y: Float32Array.from(ys), tone, gap };
    if (xs.length !== this.count) this.allocate(xs.length);
  }

  private allocate(n: number) {
    const grow = (old: Float32Array, spread: number) =>
      Float32Array.from({ length: n }, (_, i) => (i < old.length ? old[i] : Math.random() * spread));
    this.x = grow(this.x, this.width);
    this.y = grow(this.y, this.height);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.tx = new Float32Array(n);
    this.ty = new Float32Array(n);
    this.hold = new Float32Array(n);
    this.phase = new Float32Array(n);
    this.tone = new Uint8Array(n);
    this.wire = new Int8Array(n).fill(-1);
    this.next = new Int32Array(n);
    this.count = n;
  }

  /** Head for the name. `burst` makes the particles fly apart first. */
  showName(burst: boolean) {
    const name = this.name;
    if (!name) return;
    this.graph = null;
    this.wireTables = [];
    this.tx.set(name.x);
    this.ty.set(name.y);
    this.tone.set(name.tone);
    this.wire.fill(-1);
    this.launch(burst);
  }

  /** Head for the outlines and wires of the system graph. */
  showGraph(graph: Graph, burst: boolean) {
    this.graph = graph;
    this.wireTables = graph.wires.map((w) => {
      const table = new Float32Array(130);
      for (let i = 0; i <= 64; i++) table.set(along(w.points, i / 64), i * 2);
      return table;
    });

    // Fill slots in a shuffled order so each shape draws from all over the name.
    const order = Array.from({ length: this.count }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let used = 0;
    const put = (px: number, py: number, tone: number, wire = -1, phase = 0) => {
      if (used >= order.length) return;
      const i = order[used++];
      this.tx[i] = px;
      this.ty[i] = py;
      this.tone[i] = tone;
      this.wire[i] = wire;
      this.phase[i] = phase;
    };

    graph.wires.forEach((w, index) => {
      let len = 0;
      for (let i = 1; i < w.points.length; i++) len += Math.hypot(w.points[i][0] - w.points[i - 1][0], w.points[i][1] - w.points[i - 1][1]);
      const dots = Math.max(3, Math.round(len / 34));
      for (let i = 0; i < dots; i++) {
        const [px, py] = along(w.points, i / dots);
        put(px, py, w.request ? REQUEST : WIRE, index, i / dots);
      }
    });
    const c = graph.circle;
    const ring = Math.round((Math.PI * 2 * (c.r + 9)) / 9);
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2;
      put(c.x + Math.cos(a) * (c.r + 9), c.y + Math.sin(a) * (c.r + 9), NAME_SHADES - 1);
    }
    // The last card is the request node. Project cards get one halo round the whole
    // column, so there are no doubled rows of dots between neighbours.
    const last = graph.cards.length - 1;
    graph.cards.forEach((card, index) => {
      const gap = 11;
      const tone = Math.min(NAME_SHADES - 1, index);
      for (let px = card.x + card.r; px <= card.x + card.w - card.r; px += gap) {
        if (index === 0 || index === last) put(px, card.y - 5, tone);
        if (index >= last - 1) put(px, card.y + card.h + 5, tone);
      }
      for (let py = card.y + card.r; py <= card.y + card.h - card.r; py += gap) {
        put(card.x - 5, py, tone);
        put(card.x + card.w + 5, py, tone);
      }
    });
    while (used < order.length) put(Math.random() * this.width, Math.random() * this.height, DUST);
    this.launch(burst);
  }

  private launch(burst: boolean) {
    if (this.still) {
      this.snap();
      this.draw();
      return;
    }
    for (let i = 0; i < this.count; i++) {
      if (!burst) continue;
      const a = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 11;
      this.vx[i] = Math.cos(a) * speed;
      this.vy[i] = Math.sin(a) * speed;
      this.hold[i] = 120 + Math.random() * 260;
    }
    this.wake();
  }

  private snap() {
    this.x.set(this.tx);
    this.y.set(this.ty);
    this.vx.fill(0);
    this.vy.fill(0);
    this.hold.fill(0);
  }

  poke(x: number, y: number, holdMs: number) {
    if (this.still) return;
    this.pointer = { x, y, until: holdMs ? performance.now() + holdMs : Infinity };
    this.wake();
  }

  release() {
    this.pointer = { x: -1e4, y: -1e4, until: 0 };
    this.wake();
  }

  private wake() {
    if (this.raf || !this.visible || this.still || !this.count) return;
    this.last = performance.now();
    this.acc = STEP;
    this.raf = requestAnimationFrame(this.frame);
  }

  private stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
    this.visible = false;
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (now > this.pointer.until) this.pointer.x = this.pointer.y = -1e4;
    // Fixed steps, so 120Hz screens do not run at double speed.
    // A frame timestamp can be slightly older than the call that scheduled it.
    this.acc = Math.min(this.acc + Math.max(0, now - this.last), STEP * 4);
    this.last = now;
    // A frame too short for a step must not look like "at rest".
    let moving = this.acc < STEP;
    while (this.acc >= STEP) {
      moving = this.step() || moving;
      this.acc -= STEP;
    }
    this.draw();
    // At rest with nothing to do, stop burning frames.
    if (moving || this.graph || this.pointer.x > -1e3) this.raf = requestAnimationFrame(this.frame);
  };

  private step() {
    const { x, y, vx, vy, tx, ty, hold, wire, phase } = this;
    const px = this.pointer.x;
    const py = this.pointer.y;
    const radius = this.width < 640 ? 70 : 105;
    let moving = false;
    for (let i = 0; i < this.count; i++) {
      const w = wire[i];
      if (w >= 0 && hold[i] <= 0) {
        const before = phase[i];
        phase[i] = (before + 0.0022) % 1;
        const table = this.wireTables[w];
        const at = phase[i] * 64;
        const k = Math.floor(at);
        const f = at - k;
        tx[i] = table[k * 2] + (table[k * 2 + 2] - table[k * 2]) * f;
        ty[i] = table[k * 2 + 1] + (table[k * 2 + 3] - table[k * 2 + 1]) * f;
        // Wrapping back to the start jumps instead of flying across the screen.
        if (phase[i] < before) {
          x[i] = tx[i];
          y[i] = ty[i];
        }
      }
      if (hold[i] > 0) {
        hold[i] -= STEP;
        vx[i] *= 0.93;
        vy[i] *= 0.93;
      } else {
        vx[i] = (vx[i] + (tx[i] - x[i]) * 0.035) * 0.82;
        vy[i] = (vy[i] + (ty[i] - y[i]) * 0.035) * 0.82;
      }
      const dx = x[i] - px;
      const dy = y[i] - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < radius * radius && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = (1 - d / radius) * 6;
        vx[i] += (dx / d) * push;
        vy[i] += (dy / d) * push;
      }
      x[i] += vx[i];
      y[i] += vy[i];
      if (!moving && (hold[i] > 0 || Math.abs(vx[i]) + Math.abs(vy[i]) > 0.02 || Math.abs(tx[i] - x[i]) > 0.3)) moving = true;
    }
    return moving;
  }

  private draw() {
    const { ctx, x, y, tone, next, count } = this;
    if (!count || !this.name) return;
    ctx.clearRect(0, 0, this.width, this.height);

    // Links between near neighbours, found through a grid of cells one link long.
    const gap = this.name.gap;
    const link = this.graph ? 16 : gap * 1.55;
    const cols = Math.ceil(this.width / link) + 1;
    const rows = Math.ceil(this.height / link) + 1;
    if (this.head.length < cols * rows) this.head = new Int32Array(cols * rows);
    const head = this.head;
    head.fill(-1);
    for (let i = 0; i < count; i++) {
      if (tone[i] === DUST || x[i] < 0 || y[i] < 0 || x[i] >= this.width || y[i] >= this.height) continue;
      const cell = Math.floor(y[i] / link) * cols + Math.floor(x[i] / link);
      next[i] = head[cell];
      head[cell] = i;
    }
    const near = [1, cols - 1, cols, cols + 1];
    ctx.beginPath();
    for (let cell = 0; cell < cols * rows; cell++) {
      for (let i = head[cell]; i >= 0; i = next[i]) {
        for (let n = -1; n < 4; n++) {
          for (let j = n < 0 ? next[i] : (head[cell + near[n]] ?? -1); j >= 0; j = next[j]) {
            const dx = x[i] - x[j];
            const dy = y[i] - y[j];
            if (dx * dx + dy * dy < link * link) {
              ctx.moveTo(x[i], y[i]);
              ctx.lineTo(x[j], y[j]);
            }
          }
        }
      }
    }
    ctx.lineWidth = 0.6;
    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = this.palette[2];
    ctx.stroke();

    const size = this.graph ? 1.7 : Math.min(3, Math.max(1.4, gap * 0.29));
    for (let t = 0; t < this.palette.length; t++) {
      ctx.beginPath();
      const r = t === DUST ? 1.1 : t === WIRE || t === REQUEST ? 2.6 : size;
      for (let i = 0; i < count; i++) {
        if (tone[i] !== t) continue;
        ctx.moveTo(x[i] + r, y[i]);
        ctx.arc(x[i], y[i], r, 0, Math.PI * 2);
      }
      ctx.globalAlpha = t === DUST ? 0.35 : this.graph && t < NAME_SHADES ? 0.7 : 1;
      ctx.fillStyle = this.palette[t];
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
