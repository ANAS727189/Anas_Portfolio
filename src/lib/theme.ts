// The <html> class is the source of truth for the theme.
export type Theme = "light" | "dark";

const read = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

type Point = [number, number];

// A cat paw around its main pad, toes up: a start point, then cubic segments.
const PAD: Point[] = [
  [0, -18], [14, -18], [30, 4], [28, 16], [26, 30], [10, 22], [0, 22],
  [-10, 22], [-26, 30], [-28, 16], [-30, 4], [-14, -18], [0, -18],
];

function toe(x: number, y: number, rx: number, ry: number): Point[] {
  const k = 0.5523; // cubic approximation of a quarter ellipse
  return [
    [x, y - ry], [x + rx * k, y - ry], [x + rx, y - ry * k], [x + rx, y],
    [x + rx, y + ry * k], [x + rx * k, y + ry], [x, y + ry],
    [x - rx * k, y + ry], [x - rx, y + ry * k], [x - rx, y],
    [x - rx, y - ry * k], [x - rx * k, y - ry], [x, y - ry],
  ];
}

const PAW = [PAD, toe(-28, -15, 8, 11), toe(-11, -35, 9, 12), toe(11, -35, 9, 12), toe(28, -15, 8, 11)];
/** Radius of the circle that fits inside the main pad, in paw units. */
const PAD_RADIUS = 17;

/** CSS path() for the paw at a centre, size and rotation. Same commands every time, so it can tween. */
function pawPath(cx: number, cy: number, scale: number, degrees: number) {
  const a = (degrees * Math.PI) / 180;
  const cos = Math.cos(a) * scale;
  const sin = Math.sin(a) * scale;
  const at = ([x, y]: Point) => `${(cx + x * cos - y * sin).toFixed(1)} ${(cy + x * sin + y * cos).toFixed(1)}`;
  const shapes = PAW.map(([start, ...rest]) => {
    let d = `M ${at(start)}`;
    for (let i = 0; i < rest.length; i += 3) d += ` C ${rest.slice(i, i + 3).map(at).join(" ")}`;
    return `${d} Z`;
  });
  return `path("${shapes.join(" ")}")`;
}

let pending: Theme | null = null;
let running: ViewTransition | null = null;

/**
 * Switches theme with a paw print that hops off `origin`, stamps the page and
 * grows until the new theme covers it. Instant where that is not possible.
 */
export function setTheme(theme: Theme, origin?: Element) {
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Private mode: the theme still applies for this visit.
  }
  running?.skipTransition();

  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!origin || still || !document.startViewTransition || theme === (pending ?? read())) {
    pending = null;
    apply(theme);
    return;
  }

  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // Land down and to the left of the button, toes pointing into the page.
  // Phones have no empty margin up top, so the stamp drops further and lands bigger.
  const narrow = window.innerWidth < 640;
  const press = narrow ? 1.25 : 1;
  const landX = Math.max(x - 90, window.innerWidth * 0.3);
  const landY = y + (narrow ? 260 : 120);
  const far = Math.hypot(
    Math.max(landX, window.innerWidth - landX),
    Math.max(landY, window.innerHeight - landY)
  );
  const full = (far / PAD_RADIUS) * 1.1;

  pending = theme;
  root.dataset.themeVt = "";
  const transition = document.startViewTransition(() => apply(theme));
  running = transition;

  transition.ready
    .then(() => {
      root.animate(
        [
          { clipPath: pawPath(x, y, 0.05, -135), easing: "cubic-bezier(.2,.9,.3,1.3)" },
          { clipPath: pawPath(landX, landY, 1.7 * press, -140), offset: 0.3, easing: "ease-out" },
          { clipPath: pawPath(landX, landY, 1.5 * press, -140), offset: 0.46, easing: "cubic-bezier(.7,0,.8,.6)" },
          { clipPath: pawPath(landX, landY, full, -125) },
        ],
        { duration: 950, fill: "both", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {}); // skipped by a second click

  transition.finished.finally(() => {
    if (running !== transition) return;
    running = null;
    pending = null;
    delete root.dataset.themeVt;
  });
}

export function toggleTheme(origin?: Element) {
  setTheme((pending ?? read()) === "dark" ? "light" : "dark", origin);
}
