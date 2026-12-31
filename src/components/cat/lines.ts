export const PET_LINES = [
  "mrrp?",
  "prrr…",
  "behind the ear, please.",
  "prrrrr",
  "you're persistent.",
  "there's a door, you know.",
  "keep going…",
  "two more.",
  "…fine. one more.",
  "go on, then.",
];

export const AMBIENT = ["mrrp.", "hold me. or don't.", "i knock things over for a living.", "long-press me. there is a whole menu."];

const PAGES: [string, string[]][] = [
  ["/projects", ["ooh, projects. i sat on most of them.", "pick one. i'll supervise."]],
  ["/blogs", ["read it out loud?", "i only read about fish."]],
  ["/open-source", ["pull requests welcome. so are treats."]],
  ["/work-experience", ["i have 9 lives of experience."]],
  ["/contact", ["say hi. say it's from the cat."]],
];

export const linesFor = (path: string) =>
  PAGES.find(([prefix]) => path.startsWith(prefix))?.[1] ?? ["welcome. i live here.", "scroll gently, please.", "i know a secret door."];
