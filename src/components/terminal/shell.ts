// Pure command interpreter: no DOM and no React, so every command is just input -> lines.
import { LAB_DEMOS } from "@/components/lab/demos";
import { about } from "@/config/About";
import { heroConfig, socialLinks } from "@/config/Hero";
import { siteConfig } from "@/config/Meta";
import { achievementsData } from "@/data/achievements/achievements";
import { experienceData } from "@/data/experience/experience";
import { openSourceContributions } from "@/data/open-source/contributions";
import { projectsData } from "@/data/projects/projects";
import { skillsData } from "@/data/skills/skills";

export type Tone = "muted" | "accent" | "strong" | "error" | "ok";
export type Seg = string | { t: string; tone?: Tone; cmd?: string; href?: string };
export type Line = { segs: Seg[]; indent?: number } | { name: Seg; note: string };

export type Theme = "light" | "dark";
export type Effect =
  | { type: "clear" }
  | { type: "exit" }
  | { type: "theme"; value: Theme }
  | { type: "open"; href: string };

export interface BlogEntry {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
}

export interface Context {
  cwd: string;
  history: string[];
  theme: Theme;
  blogs: BlogEntry[] | "loading" | "failed";
}

export interface Result {
  lines: Line[];
  cwd?: string;
  effect?: Effect;
}

const DIRS = ["projects", "experience", "skills", "blogs", "open-source", "lab"] as const;
type Dir = (typeof DIRS)[number];
const FILES = ["about", "contact", "achievements"] as const;

export const COMMANDS: [name: string, usage: string, note: string][] = [
  ["help", "help", "this list"],
  ["ls", "ls [projects|experience|blogs|skills|lab]", "look around"],
  ["cd", "cd <dir>", "move into a folder"],
  ["pwd", "pwd", "where am I"],
  ["cat", "cat <path>", "read something, e.g. cat projects/lattice"],
  ["open", "open <thing>", "resume, github, lab, a project, a post (--code for source)"],
  ["git", "git log [--oneline] | git branch", "career as commits, projects as branches"],
  ["whoami", "whoami", "the short version"],
  ["contact", "contact", "email, phone, socials"],
  ["status", "status", "are the live demos up?"],
  ["theme", "theme [light|dark]", "flip the lights"],
  ["history", "history", "what you typed"],
  ["clear", "clear", "wipe the screen (ctrl+l)"],
  ["exit", "exit", "close (esc)"],
];

const text = (...segs: Seg[]): Line => ({ segs });
const indented = (indent: number, ...segs: Seg[]): Line => ({ segs, indent });
const blank = text("");
const muted = (t: string): Seg => ({ t, tone: "muted" });
const strong = (t: string): Seg => ({ t, tone: "strong" });
const run = (t: string, cmd = t): Seg => ({ t, cmd, tone: "accent" });
const fail = (message: string, ...rest: Line[]): Result => ({ lines: [text({ t: message, tone: "error" }), ...rest] });

/** Content is editable from the admin, so only these schemes ever become links. */
export const safeHref = (href: string | undefined) =>
  href && /^(https?:\/\/|mailto:|tel:|\/(?![/\\]))/i.test(href) ? href : undefined;

const link = (label: string, href: string | undefined): Seg => {
  const safe = safeHref(href);
  return safe ? { t: label, href: safe, tone: "accent" } : label;
};

export const slugify = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function withSlugs<T>(items: readonly T[], label: (item: T) => string) {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = slugify(label(item).split(" - ")[0].replace(/\b(pvt|ltd)\b\.?/gi, "")) || "item";
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { slug: n > 1 ? `${base}-${n}` : base, item };
  });
}

const projects = withSlugs(projectsData, (p) => p.title);
const jobs = withSlugs(experienceData, (e) => e.companyName);
const skills = withSlugs(skillsData, (s) => s.category);
const oss = withSlugs(openSourceContributions, (o) => o.project.split("/").pop() ?? o.project);

function entries(dir: Dir, ctx: Context): { slug: string; note: string }[] {
  switch (dir) {
    case "projects":
      return projects.map(({ slug, item }) => ({ slug, note: item.technologies.slice(0, 4).join(", ") }));
    case "experience":
      return jobs.map(({ slug, item }) => ({ slug, note: `${item.position} · ${item.duration}` }));
    case "skills":
      return skills.map(({ slug, item }) => ({ slug, note: `${item.items.length} items` }));
    case "open-source":
      return oss.map(({ slug, item }) => ({ slug, note: `${item.merged} merged · ${item.project}` }));
    case "lab":
      return LAB_DEMOS.map(({ slug, title }) => ({ slug, note: title }));
    case "blogs":
      return typeof ctx.blogs === "string" ? [] : ctx.blogs.map((b) => ({ slug: b.slug, note: b.title }));
  }
}

type Node =
  | { kind: "root" }
  | { kind: "dir"; dir: Dir }
  | { kind: "file"; file: (typeof FILES)[number] }
  | { kind: "entry"; dir: Dir; slug: string };

const isDir = (value: string): value is Dir => (DIRS as readonly string[]).includes(value);
const isFile = (value: string): value is (typeof FILES)[number] => (FILES as readonly string[]).includes(value);

function walk(parts: string[], ctx: Context): Node | null {
  if (parts.length === 0) return { kind: "root" };
  const [head, tail, extra] = parts;
  const name = head.toLowerCase();
  if (extra !== undefined) return null;
  if (tail === undefined) return isDir(name) ? { kind: "dir", dir: name } : isFile(name) ? { kind: "file", file: name } : null;
  if (!isDir(name)) return null;

  const wanted = slugify(tail);
  if (!wanted) return null;
  const slugs = entries(name, ctx).map((e) => e.slug);
  const exact = slugs.find((s) => s === tail || slugify(s) === wanted);
  // Otherwise accept an unambiguous prefix: "cat projects/dev" is enough.
  const prefixed = slugs.filter((s) => slugify(s).startsWith(wanted));
  const slug = exact ?? (prefixed.length === 1 ? prefixed[0] : undefined);
  return slug ? { kind: "entry", dir: name, slug } : null;
}

function resolve(path: string, ctx: Context): Node | null {
  const absolute = /^[~/]/.test(path);
  const parts = absolute || !ctx.cwd ? [] : [ctx.cwd];
  for (const part of path.replace(/^~/, "").split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  }
  // Be forgiving: "cat about" still works from inside a folder.
  return walk(parts, ctx) ?? (absolute || path.startsWith(".") ? null : walk(path.split("/").filter(Boolean), ctx));
}

function blogNotice(ctx: Context): Line | null {
  if (ctx.blogs === "loading") return text(muted("Still fetching posts, try again in a second."));
  if (ctx.blogs === "failed") return text({ t: "Couldn't load the post index. ", tone: "error" }, link("Read the blog", "/blogs"));
  return null;
}

function listDir(dir: Dir, ctx: Context): Line[] {
  const notice = dir === "blogs" ? blogNotice(ctx) : null;
  if (notice) return [notice];
  const list = entries(dir, ctx);
  if (!list.length) return [text(muted("(empty)"))];
  return list.map(({ slug, note }) => ({ name: run(slug, `cat ~/${dir}/${slug}`), note }));
}

function listRoot(): Line[] {
  return [
    ...DIRS.map((d): Line => ({ name: run(`${d}/`, `ls ~/${d}`), note: "" })),
    ...FILES.map((f): Line => ({ name: run(f, `cat ~/${f}`), note: "" })),
  ];
}

const phoneDisplay = () => siteConfig.author.phone.replace(/^\+91\s*/, "+91 ");

function contactLines(): Line[] {
  const { email, phone } = siteConfig.author;
  return [
    { name: link(email, `mailto:${email}`), note: "email" },
    { name: link(phoneDisplay(), `tel:${phone.replace(/\s/g, "")}`), note: "phone" },
    ...socialLinks
      .filter((s) => !s.href.startsWith("mailto:"))
      .map((s): Line => ({ name: link(s.label, s.href), note: s.href.replace(/^https?:\/\/(www\.)?|\/$/g, "") })),
    text(muted("or use "), link("the contact form", "/contact")),
  ];
}

const bullets = (items: readonly string[]) => items.map((item) => indented(2, muted("• "), item));

function show(node: Node, ctx: Context): Line[] {
  if (node.kind === "root") return listRoot();
  if (node.kind === "dir") return listDir(node.dir, ctx);
  if (node.kind === "file") {
    if (node.file === "contact") return contactLines();
    if (node.file === "achievements") {
      return achievementsData.flatMap((a) => [text(strong(a.title)), indented(2, a.description)]);
    }
    return [
      text(strong(siteConfig.author.name), muted(` · ${heroConfig.title}`)),
      text(about.description),
      blank,
      text(muted("next: "), run("ls projects"), "  ", run("git log --oneline"), "  ", run("contact")),
    ];
  }

  const { dir, slug } = node;
  if (dir === "projects") {
    const p = projects.find((x) => x.slug === slug)!.item;
    return [
      text(strong(p.title)),
      text(p.description),
      blank,
      ...bullets(p.features),
      blank,
      text(muted("stack  "), p.technologies.join(", ")),
      text(
        ...(p.liveLink ? [muted("live   "), link(p.liveLink, p.liveLink)] : [muted("no live link")]),
      ),
      ...(p.githubLink ? [text(muted("code   "), link(p.githubLink, p.githubLink))] : []),
      text(run(`open ${slug}`), ...(p.liveLink && p.githubLink ? ["  ", run(`open ${slug} --code`)] : [])),
    ];
  }
  if (dir === "experience") {
    const e = jobs.find((x) => x.slug === slug)!.item;
    return [
      text(strong(e.position), muted(" @ "), link(e.companyName, e.link)),
      text(muted([e.duration, e.type].filter(Boolean).join(" · "))),
      blank,
      ...bullets(e.description),
      blank,
      text(muted("stack  "), e.technologies.join(", ")),
    ];
  }
  if (dir === "skills") {
    const s = skills.find((x) => x.slug === slug)!.item;
    return [text(strong(s.category)), text(s.items.join(", "))];
  }
  if (dir === "open-source") {
    const o = oss.find((x) => x.slug === slug)!.item;
    return [
      text(strong(o.project), muted(` · ${o.merged} merged, ${o.open} open`)),
      text(o.description),
      ...bullets(o.highlights),
      text(link("view pull requests", o.link)),
    ];
  }
  if (dir === "lab") {
    const demo = LAB_DEMOS.find((x) => x.slug === slug)!;
    return [text(strong(demo.title)), text(demo.blurb), text(run(`open ${slug}`))];
  }
  const post = typeof ctx.blogs === "string" ? undefined : ctx.blogs.find((b) => b.slug === slug);
  if (!post) return [blogNotice(ctx) ?? text(muted("Post not found."))];
  return [
    text(strong(post.title)),
    text(muted([post.date, post.tags.join(", ")].filter(Boolean).join(" · "))),
    text(post.description),
    text(run(`open blogs/${post.slug}`)),
  ];
}

/** Stable short hash so each commit keeps the same id between visits. */
function hash(value: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

function startOf(duration: string) {
  const [, month, year] = /([A-Za-z]{3})[a-z]*\s+(\d{4})/.exec(duration) ?? [];
  const index = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf((month ?? "").toLowerCase());
  return year && index >= 0 ? Number(year) * 12 + index / 3 : 0;
}

function git(args: string[]): Result {
  const [sub, ...flags] = args;
  if (sub === "log") {
    const oneline = flags.includes("--oneline");
    const commits = [...jobs].sort((a, b) => startOf(b.item.duration) - startOf(a.item.duration));
    const lines = commits.flatMap(({ slug, item }, i): Line[] => {
      const id: Seg = { t: hash(`${item.companyName}|${item.duration}`), cmd: `cat ~/experience/${slug}`, tone: "accent" };
      const head: Seg = i === 0 ? { t: "(HEAD -> main) ", tone: "ok" } : "";
      const subject = `${item.position} @ ${item.companyName}`;
      if (oneline) return [indented(2, id, " ", head, subject, muted(` · ${item.duration}`))];
      return [
        text(muted("commit "), id, " ", head),
        text(muted(`Author: ${siteConfig.author.name} <${siteConfig.author.email}>`)),
        text(muted(`Date:   ${item.duration}`)),
        indented(4, strong(subject)),
        ...item.description.map((d) => indented(4, `- ${d}`)),
        blank,
      ];
    });
    return {
      lines: [...lines, text(muted(`${projects.length} projects live on other branches: `), run("git branch"))],
    };
  }
  if (sub === "branch") {
    return {
      lines: [
        text({ t: "* main", tone: "ok" }),
        ...projects.map(({ slug }) => indented(2, run(slug, `cat ~/projects/${slug}`))),
      ],
    };
  }
  if (sub === "status") return { lines: [text("On branch main"), text("nothing to commit, working tree clean")] };
  return fail("usage: git log [--oneline] | git branch", text(run("git log --oneline")));
}

function pages(): Record<string, string | undefined> {
  const social = (label: string) => socialLinks.find((s) => s.label.toLowerCase() === label)?.href;
  const resume = heroConfig.buttons.find((b) => /resume|cv/i.test(b.text))?.href;
  return {
    home: "/",
    work: "/work-experience",
    projects: "/projects",
    blogs: "/blogs",
    "open-source": "/open-source",
    contact: "/contact",
    status: "/status",
    lab: "/lab",
    ...Object.fromEntries(LAB_DEMOS.map((demo) => [demo.slug, demo.href])),
    resume,
    github: social("github"),
    linkedin: social("linkedin"),
    twitter: social("twitter"),
    email: `mailto:${siteConfig.author.email}`,
  };
}

function open(args: string[], ctx: Context): Result {
  const wantsCode = args.includes("--code");
  const target = args.find((a) => !a.startsWith("--"))?.replace(/\/$/, "");
  if (!target) return fail("usage: open <thing>", text(run("open resume"), "  ", run("open github"), "  ", run("open projects")));

  let href: string | undefined = pages()[target.replace(/^~\//, "").toLowerCase()];
  if (!href) {
    let node = resolve(target, ctx);
    // A bare project name works from anywhere.
    if (!node) node = resolve(`~/projects/${target}`, ctx) ?? resolve(`~/blogs/${target}`, ctx);
    if (node?.kind === "entry") {
      const { dir, slug } = node;
      if (dir === "projects") {
        const p = projects.find((x) => x.slug === slug)!.item;
        href = wantsCode ? p.githubLink : (p.liveLink ?? p.githubLink);
        if (!href) return fail(`open: ${slug} has no ${wantsCode ? "public source" : "public link"}`);
      } else if (dir === "experience") href = jobs.find((x) => x.slug === slug)!.item.link;
      else if (dir === "open-source") href = oss.find((x) => x.slug === slug)!.item.link;
      else if (dir === "blogs") href = `/blogs/${slug}`;
      else if (dir === "lab") href = `/lab/${slug}`;
    }
  }
  const safe = safeHref(href);
  if (!safe) return fail(`open: nothing to open for "${target}"`, text(muted("try "), run("ls projects")));
  return { lines: [text(muted("opening "), link(safe, safe))], effect: { type: "open", href: safe } };
}

const CAT = String.raw` /\_/\
( o.o )
 > ^ <`;

export function execute(input: string, ctx: Context): Result {
  const [name = "", ...args] = input.trim().split(/\s+/);
  const paths = args.filter((a) => !a.startsWith("-"));

  switch (name.toLowerCase()) {
    case "":
      return { lines: [] };
    case "help":
      return {
        lines: [
          ...COMMANDS.map(([cmd, usage, note]): Line => ({
            // Commands that need an argument just explain themselves.
            name: ["cd", "cat", "open"].includes(cmd) ? strong(usage) : run(usage, cmd === "git" ? "git log --oneline" : cmd),
            note,
          })),
          text(muted("tab completes · ↑↓ history · a few commands aren't listed")),
        ],
      };
    case "ls":
    case "ll": {
      const node = resolve(paths[0] ?? ".", ctx);
      if (!node) return fail(`ls: ${paths[0]}: no such file or directory`);
      if (node.kind === "root" || node.kind === "dir") return { lines: show(node, ctx) };
      return { lines: [text(paths[0])] };
    }
    case "cd": {
      const target = paths[0] ?? "~";
      const node = target === ".." ? ({ kind: "root" } as const) : resolve(target, ctx);
      if (!node) return fail(`cd: ${target}: no such directory`);
      if (node.kind === "root") return { lines: [], cwd: "" };
      if (node.kind === "dir") return { lines: listDir(node.dir, ctx), cwd: node.dir };
      return fail(`cd: ${target}: not a directory`, text(muted("try "), run(`cat ${target}`)));
    }
    case "pwd":
      return { lines: [text(`/home/anas${ctx.cwd ? `/${ctx.cwd}` : ""}`)] };
    case "cat": {
      if (!paths.length) return fail("usage: cat <path>", text(muted("try "), run("cat about")));
      const node = resolve(paths[0], ctx);
      if (!node) return fail(`cat: ${paths[0]}: no such file`, text(muted("see what's there with "), run("ls")));
      if (node.kind === "root" || node.kind === "dir") {
        return fail(`cat: ${paths[0]}: is a directory`, ...show(node, ctx));
      }
      return { lines: show(node, ctx) };
    }
    case "git":
      return git(args);
    case "open":
      return open(args, ctx);
    case "whoami":
      return {
        lines: [
          text(strong(siteConfig.author.name), muted(` · ${heroConfig.title}`)),
          text(muted("you, on the other hand, are a welcome guest. "), run("cat about")),
        ],
      };
    case "contact":
      return { lines: contactLines() };
    case "status":
      return { lines: [text("Live demo and project health: ", link("/status", "/status"))] };
    case "theme": {
      const wanted = args[0]?.toLowerCase();
      if (wanted && wanted !== "light" && wanted !== "dark") return fail("usage: theme [light|dark]");
      const value: Theme = (wanted as Theme | undefined) ?? (ctx.theme === "dark" ? "light" : "dark");
      return { lines: [text(muted(`theme set to ${value}`))], effect: { type: "theme", value } };
    }
    case "history":
      return { lines: ctx.history.map((h, i) => text(muted(`${String(i + 1).padStart(3)}  `), run(h))) };
    case "clear":
      return { lines: [], effect: { type: "clear" } };
    case "exit":
    case "quit":
      return { lines: [], effect: { type: "exit" } };
    case "sudo":
      if (/^hire([ -](me|anas))?$/i.test(args.join(" "))) {
        return {
          lines: [
            text({ t: "[sudo] excellent decision. Permission granted.", tone: "ok" }),
            ...contactLines(),
          ],
        };
      }
      return fail("guest is not in the sudoers file. This incident will be reported to the cat.", text(muted("though "), run("sudo hire anas"), muted(" might work")));
    case "meow":
      return { lines: [text({ t: CAT, tone: "accent" }), text(muted("the cat has root. it will not be taking questions."))] };
    default:
      return fail(`${name}: command not found`, text(muted("type "), run("help")));
  }
}

function candidates(command: string, partial: string, ctx: Context): string[] {
  if (command === "theme") return ["light", "dark"];
  if (command === "git") return ["log", "branch", "status", "--oneline"];
  if (!["ls", "ll", "cd", "cat", "open"].includes(command)) return [];

  const slash = partial.lastIndexOf("/");
  if (slash >= 0) {
    const base = partial.slice(0, slash + 1);
    const node = resolve(base, ctx);
    if (node?.kind === "root") return [...DIRS.map((d) => `${base}${d}/`), ...FILES.map((f) => base + f)];
    return node?.kind === "dir" ? entries(node.dir, ctx).map((e) => base + e.slug) : [];
  }
  const local = ctx.cwd && isDir(ctx.cwd) ? entries(ctx.cwd, ctx).map((e) => e.slug) : [];
  const folders = DIRS.map((d) => `${d}/`);
  if (command === "cd") return [...folders, ".."];
  if (command === "open") return [...new Set([...local, ...Object.keys(pages()), ...projects.map((p) => p.slug), ...folders])];
  return [...local, ...folders, ...FILES];
}

/** Tab completion for the word being typed. */
export function complete(input: string, ctx: Context): { input: string; options: string[] } {
  const words = input.replace(/^\s+/, "").split(/\s+/);
  const partial = words[words.length - 1];
  const pool = words.length === 1 ? COMMANDS.map(([cmd]) => cmd) : candidates(words[0].toLowerCase(), partial, ctx);
  const matches = pool.filter((c) => c.toLowerCase().startsWith(partial.toLowerCase()));
  if (!matches.length) return { input, options: [] };

  let prefix = matches[0];
  for (const match of matches) while (!match.startsWith(prefix) && prefix) prefix = prefix.slice(0, -1);
  if (prefix.length < partial.length) prefix = partial;
  const done = matches.length === 1 && !prefix.endsWith("/") ? " " : "";
  return {
    input: input.slice(0, input.length - partial.length) + prefix + done,
    options: matches.length > 1 && prefix === partial ? matches : [],
  };
}
