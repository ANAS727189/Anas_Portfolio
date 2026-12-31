// The /lab demos, shared by the hub page, the terminal and the sitemap.
export const LAB_DEMOS = [
  {
    slug: "zlang",
    href: "/lab/zlang",
    title: "Z-- playground",
    project: "Z-Studio",
    blurb: "Write Z--, my own language, and watch it turn into tokens, a syntax tree and LLVM IR.",
    action: "Compile something",
  },
  {
    slug: "broker",
    href: "/lab/broker",
    title: "Message broker",
    project: "Message Broker System",
    blurb: "My Go log store running as WebAssembly. Produce, rotate segments, kill a consumer.",
    action: "Start producing",
  },
  {
    slug: "crdt",
    href: "/lab/crdt",
    title: "Cut the cable",
    project: "Lattice",
    blurb: "Two replicas of one document. Disconnect them, type on both sides, plug them back in.",
    action: "Break the network",
  },
] as const;

export type LabSlug = (typeof LAB_DEMOS)[number]["slug"];
