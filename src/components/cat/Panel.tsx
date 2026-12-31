"use client";
import { useState } from "react";
import type { Play } from "./engine";
import { BADGES, TRICKS, readLife } from "./life";
import { MOODS } from "./moods";

type Props = { laser: boolean; style: React.CSSProperties; onPlay: (what: Play) => void; onRename: (name: string) => void; onClose: () => void };

const TOYS: [Play, string, string][] = [
  ["feed", "🐟", "Feed"],
  ["yarn", "🧶", "Yarn"],
  ["feather", "🪶", "Feather"],
  ["mouse", "🐭", "Mouse"],
  ["box", "📦", "Box"],
  ["laser", "🔴", "Laser"],
  ["nap", "💤", "Nap"],
];

const ago = (at: number) => {
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? "now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

/** The cat's card: how it is doing, what to do with it, and what it remembers. */
export default function Panel({ laser, style, onPlay, onRename, onClose }: Props) {
  const life = readLife();
  const [tab, setTab] = useState<"play" | "diary">("play");
  const bars: [string, number][] = [
    ["Fed", life.food],
    ["Energy", life.energy],
    ["Fun", life.fun],
    ["Bond", life.bond],
  ];

  return (
    <div className="cat-menu" role="dialog" aria-label="Your cat" style={style}>
      <div className="cat-menu-head">
        <input
          aria-label="Cat's name"
          placeholder="Name me"
          maxLength={16}
          defaultValue={life.name}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          onBlur={(e) => e.currentTarget.value.trim() !== life.name && onRename(e.currentTarget.value)}
        />
        <button type="button" aria-pressed={tab === "play"} onClick={() => setTab("play")}>Play</button>
        <button type="button" aria-pressed={tab === "diary"} onClick={() => setTab("diary")}>Diary</button>
        <button type="button" aria-label="Close" onClick={onClose}>✕</button>
      </div>

      {tab === "play" ? (
        <>
          <dl>
            {bars.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
                  <i style={{ transform: `scaleX(${value / 100})` }} data-low={value < 30} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="cat-grid">
            {TOYS.filter(([id]) => laser || id !== "laser").map(([id, icon, label]) => (
              <button type="button" key={id} onClick={() => onPlay(id)}>
                <span aria-hidden="true">{icon}</span>
                {label}
              </button>
            ))}
          </div>
          <p>Cat things</p>
          <div className="cat-moods">
            {MOODS.map(([id, icon, label]) => (
              <button type="button" key={id} onClick={() => onPlay(id)}>
                <span aria-hidden="true">{icon}</span>
                {label}
              </button>
            ))}
          </div>
          <p>Tricks</p>
          <div className="cat-tricks">
            {TRICKS.map((t) => {
              const locked = life.bond < t.bond;
              return (
                <button type="button" key={t.id} disabled={locked} title={locked ? `Unlocks at bond ${t.bond}` : undefined} onClick={() => onPlay(t.id)}>
                  {locked ? `🔒 ${t.bond}` : t.label}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <p>
            Badges {life.done.length}/{Object.keys(BADGES).length}
          </p>
          <ul className="cat-badges">
            {Object.entries(BADGES).map(([id, label]) => (
              <li key={id} data-got={life.done.includes(id)}>{label}</li>
            ))}
          </ul>
          <p>Diary</p>
          <ul>
            {life.diary.length ? (
              life.diary.map((e) => (
                <li key={e.at + e.text}>
                  <time>{ago(e.at)}</time> {e.text}
                </li>
              ))
            ) : (
              <li>Nothing yet. Play with me.</li>
            )}
          </ul>
        </>
      )}
    </div>
  );
}
