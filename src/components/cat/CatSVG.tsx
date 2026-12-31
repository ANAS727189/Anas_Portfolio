// The site cat, shared by every place it shows up. Animations live in globals.css (.nk-*).
export type CatVariant =
  | "black"
  | "ginger"
  | "gray"
  | "cream"
  | "mocha"
  | "blue"
  | "tuxedo"
  | "orange-tabby"
  | "calico"
  | "lilac"
  | "cinnamon"
  | "white"
  | "tortoiseshell"
  | "russian-blue";

export interface CatPalette {
  furDark: string;
  furMid: string;
  furLight: string;
  /** Optional override for chest/belly patch (tuxedo, calico) */
  patch?: string;
}

export const CAT_PALETTES: Record<CatVariant, CatPalette> = {
  // ── originals ──────────────────────────────────────────────
  black: {
    furDark:  "#0d0d0d",
    furMid:   "#161616",
    furLight: "#1e1e1e",
  },
  ginger: {
    furDark:  "#9b4d1f",
    furMid:   "#b85f26",
    furLight: "#cf7a3a",
  },
  gray: {
    furDark:  "#4a4a4f",
    furMid:   "#5c5d63",
    furLight: "#73757c",
  },
  cream: {
    furDark:  "#b7a78f",
    furMid:   "#cbbb9f",
    furLight: "#dfd2bb",
  },
  mocha: {
    furDark:  "#4e342e",
    furMid:   "#6d4c41",
    furLight: "#8d6e63",
  },
  blue: {
    furDark:  "#355c7d",
    furMid:   "#3f6b92",
    furLight: "#5d87ad",
  },

  // ── new cat-lover favourites ────────────────────────────────

  /** Classic black-and-white tuxedo cat */
  tuxedo: {
    furDark:  "#111111",
    furMid:   "#1a1a1a",
    furLight: "#f5f5f5",   // white chest / paws
    patch:    "#f5f5f5",
  },

  /** Vivid orange tabby — think Garfield */
  "orange-tabby": {
    furDark:  "#c44b00",
    furMid:   "#e05a00",
    furLight: "#f07b2a",
  },

  /** Calico — warm white base with ginger highlights */
  calico: {
    furDark:  "#c47a3a",
    furMid:   "#e8c9a0",
    furLight: "#f5ede0",
    patch:    "#c44040",   // tortie patch hint
  },

  /** Lilac / lavender — rare dilute colour, very coveted */
  lilac: {
    furDark:  "#8c7aaa",
    furMid:   "#a892c2",
    furLight: "#c8b8d8",
  },

  /** Cinnamon — warm brown like a Abyssinian */
  cinnamon: {
    furDark:  "#7a3b10",
    furMid:   "#9c5020",
    furLight: "#be7040",
  },

  /** Pure snow white — like a Turkish Angora */
  white: {
    furDark:  "#d8d8d8",
    furMid:   "#ebebeb",
    furLight: "#ffffff",
  },

  /** Tortoiseshell — dark brown + ginger + black swirls */
  tortoiseshell: {
    furDark:  "#2a1a0a",
    furMid:   "#7a3a10",
    furLight: "#c06020",
  },

  /** Russian Blue — distinctive blue-grey with silver tips */
  "russian-blue": {
    furDark:  "#3a4a5a",
    furMid:   "#4e6070",
    furLight: "#7a96a8",
  },
};

export default function CatSVG({
  pose,
  palette,
  size = 80,
}: {
  pose: "walk" | "sit";
  palette: CatPalette;
  size?: number;
}) {
  // For tuxedo: paws and chest use furLight (white)
  const pawColor  = palette.patch ?? palette.furDark;
  const pawColor2 = palette.patch ?? palette.furMid;

  return (
    <svg
      viewBox="0 0 76 76"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: "visible", display: "block" }}
      aria-hidden="true"
    >
      <ellipse cx="38" cy="67" rx="21" ry="4" fill="#000" opacity="0.10" />

      <g className={`nk-${pose}`}>
        <g className="nk-bob">

          {/* BACK LEGS */}
          <g transform="translate(47,46)">
            <g className="nk-la">
              <rect x="-3.5" y="0" width="7" height="14" rx="3.5" fill={palette.furDark} />
              <g transform="translate(0,14)"><g className="nk-pa">
                <ellipse cx="0" cy="2.5" rx="4.2" ry="2.8" fill={pawColor} />
              </g></g>
            </g>
          </g>
          <g transform="translate(41,46)">
            <g className="nk-lb">
              <rect x="-3.5" y="0" width="7" height="14" rx="3.5" fill={palette.furMid} />
              <g transform="translate(0,14)"><g className="nk-pb">
                <ellipse cx="0" cy="2.5" rx="4.2" ry="2.8" fill={pawColor2} />
              </g></g>
            </g>
          </g>

          {/* TAIL */}
          <g transform="translate(53,38)">
            <g className="nk-tail">
              <path d="M 0 0 Q 18 -5 14 -26" stroke={palette.furDark} strokeWidth="5.5"
                fill="none" strokeLinecap="round" />
              <circle cx="14" cy="-26" r="4" fill={palette.furLight} />
            </g>
          </g>

          {/* BODY */}
          <ellipse cx="33" cy="43" rx="10" ry="6" fill={palette.furMid} />
          <ellipse cx="37" cy="40" rx="18" ry="12" fill={palette.furDark} />
          {/* Chest patch for tuxedo / calico */}
          {palette.patch && (
            <ellipse cx="30" cy="42" rx="6" ry="5" fill={palette.patch} opacity="0.85" />
          )}

          {/* NECK + HEAD */}
          <ellipse cx="22" cy="34" rx="9" ry="6" fill={palette.furDark} />
          <circle  cx="18" cy="22" r="14" fill={palette.furDark} />

          {/* EARS */}
          <polygon points="6,17 10,2 18,14"           fill={palette.furDark} />
          <polygon points="8.5,15.5 11.5,5.5 17,13.5" fill="#bf5c72" />
          <g className="nk-ear">
            <polygon points="18,14 24,2 29,15"            fill={palette.furDark} />
            <polygon points="19.5,13.5 24,5.5 27.5,14"   fill="#bf5c72" />
          </g>

          {/* EYES */}
          <ellipse cx="13.5" cy="22.5" rx="4" ry="4.5" fill={palette.furLight} opacity="0.5" />
          <ellipse cx="22"   cy="22.5" rx="4" ry="4.5" fill={palette.furLight} opacity="0.5" />
          <g className="nk-el">
            <ellipse cx="13.5" cy="22" rx="3.5" ry="4.2" fill="white" />
            <circle  cx="14"   cy="22.5" r="2.4" fill="#0d0d0d" />
            <circle  cx="15.1" cy="21.1" r="1"   fill="white" />
            <circle  cx="13.2" cy="23.5" r="0.5" fill="white" opacity="0.7" />
          </g>
          <g className="nk-er">
            <ellipse cx="22" cy="22" rx="3.5" ry="4.2" fill="white" />
            <circle  cx="22.5" cy="22.5" r="2.4" fill="#0d0d0d" />
            <circle  cx="23.6" cy="21.1" r="1"   fill="white" />
            <circle  cx="21.8" cy="23.5" r="0.5" fill="white" opacity="0.7" />
          </g>

          {/* NOSE */}
          <polygon points="16.5,27.5 18.5,30 20.5,27.5" fill="#ff4466" />

          {/* MOUTH */}
          <path d="M 16 30 Q 18.5 33.5 21 30"
            stroke="#444" strokeWidth="1" fill="none" strokeLinecap="round" />

          {/* BLUSH */}
          <ellipse cx="10.5" cy="26.5" rx="3" ry="2" fill="#ff7799" opacity="0.22" />
          <ellipse cx="25.5" cy="26.5" rx="3" ry="2" fill="#ff7799" opacity="0.22" />

          {/* WHISKERS */}
          <line x1="0"  y1="26"   x2="12" y2="27"   stroke="#bbb" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="0"  y1="29"   x2="12" y2="28.5" stroke="#bbb" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="1"  y1="24"   x2="11" y2="25.5" stroke="#bbb" strokeWidth="0.7" strokeLinecap="round" />
          <line x1="25" y1="27"   x2="37" y2="26"   stroke="#bbb" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="25" y1="28.5" x2="37" y2="29"   stroke="#bbb" strokeWidth="0.9" strokeLinecap="round" />
          <line x1="25" y1="25.5" x2="35" y2="24"   stroke="#bbb" strokeWidth="0.7" strokeLinecap="round" />

          {/* FRONT LEGS */}
          <g transform="translate(21,46)">
            <g className="nk-lb">
              <rect x="-3.5" y="0" width="7" height="14" rx="3.5" fill={palette.furDark} />
              <g transform="translate(0,14)"><g className="nk-pb">
                <ellipse cx="0" cy="2.5" rx="4.2" ry="2.8" fill={pawColor} />
              </g></g>
            </g>
          </g>
          <g transform="translate(27,46)">
            <g className="nk-la">
              <rect x="-3.5" y="0" width="7" height="14" rx="3.5" fill={palette.furMid} />
              <g transform="translate(0,14)"><g className="nk-pa">
                <ellipse cx="0" cy="2.5" rx="4.2" ry="2.8" fill={pawColor2} />
              </g></g>
            </g>
          </g>

        </g>
      </g>
    </svg>
  );
}

/** Curled up, eyes shut, tail wrapped round: the idle cat. */
export function SleepingCat({ palette, size = 72 }: { palette: CatPalette; size?: number }) {
  return (
    <svg viewBox="0 0 76 56" width={size} height={(size * 56) / 76} style={{ overflow: "visible", display: "block" }} aria-hidden="true">
      <ellipse cx="39" cy="50" rx="30" ry="4" fill="#000" opacity="0.1" />
      <g className="nk-breathe">
        <ellipse cx="43" cy="34" rx="26" ry="17" fill={palette.furDark} />
        <circle cx="23" cy="35" r="13" fill={palette.furDark} />
        <polygon points="11,31 12,17 22,24" fill={palette.furDark} />
        <polygon points="24,23 34,16 34,30" fill={palette.furDark} />
        <polygon points="13.5,28 14,21 19,24.5" fill="#bf5c72" />
        <polygon points="27,23.5 32,19.5 32,27" fill="#bf5c72" />
        <path d="M 66 37 Q 68 51 45 49 Q 30 48 22 47" stroke={palette.furMid} strokeWidth="6.5" fill="none" strokeLinecap="round" />
        <circle cx="22" cy="47" r="3.6" fill={palette.furLight} />
        <path d="M 14 35 q 3 2.6 6 0 M 26 35 q 3 2.6 6 0" stroke="#bbb" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <polygon points="21,39 23,41 25,39" fill="#ff4466" />
        <path d="M 2 39 L 13 40 M 3 43 L 13 42 M 33 40 L 44 39 M 33 42 L 43 43" stroke="#bbb" strokeWidth="0.8" strokeLinecap="round" />
      </g>
    </svg>
  );
}
