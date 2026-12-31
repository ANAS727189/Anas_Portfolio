// Module scope, so closing and reopening keeps the session until the page is reloaded.
import type { BlogEntry, Context, Line } from "./shell";

export interface Entry {
  id: number;
  prompt?: string;
  input?: string;
  lines: Line[];
}

export const session: { entries: Entry[]; history: string[]; cwd: string; nextId: number; blogs: Context["blogs"] } = {
  entries: [],
  history: [],
  cwd: "",
  nextId: 1,
  blogs: "loading",
};
let blogRequest: Promise<void> | null = null;

export function loadBlogs() {
  blogRequest ??= fetch("/api/terminal/blogs")
    .then((res) => (res.ok ? (res.json() as Promise<BlogEntry[]>) : Promise.reject(res.status)))
    .then((blogs) => {
      session.blogs = blogs;
    })
    .catch(() => {
      session.blogs = "failed";
      blogRequest = null;
    });
  return blogRequest;
}

export function saveEntries(entries: Entry[]) {
  session.entries = entries.slice(-80);
  return session.entries;
}

export function remember(input: string) {
  session.history = [...session.history, input].slice(-100);
}

export function changeDir(cwd: string) {
  session.cwd = cwd;
}

export const takeId = () => session.nextId++;
