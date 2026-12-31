import "server-only";
import { unstable_cache } from "next/cache";
import { projectsData } from "@/data/projects/projects";
import { buildTargets, checkUrl, isHistory, DATA_BRANCH, DATA_FILE } from "./core.mjs";
import { githubReadToken } from "@/lib/env";

export const STATUS_REVALIDATE_SECONDS = 300;
const PAGE_TIMEOUT_MS = 10_000;

export type Target = ReturnType<typeof buildTargets>[number];
export type Result = Awaited<ReturnType<typeof checkUrl>>;
export type ServiceStatus = Target & { result: Result };
export type History = import("./core.mjs").History;
export type HistoryState =
  | { state: "ok"; history: History }
  | { state: "collecting" }
  | { state: "unavailable" };

// Only URLs from the committed project data are ever requested.
async function probe(targets: Target[]) {
  return {
    checkedAt: new Date().toISOString(),
    services: await Promise.all(
      targets.map(async (target): Promise<ServiceStatus> => {
        const result = await checkUrl(target.url, PAGE_TIMEOUT_MS);
        // A timeout from a single attempt is often a sleeping free-tier host.
        const slow = result.code === 0 && result.reason?.startsWith("No response");
        return { ...target, result: slow ? { ...result, code: 1 } : result };
      })
    ),
  };
}

const runChecks = unstable_cache(probe, ["status-checks"], { revalidate: STATUS_REVALIDATE_SECONDS });

/** `fresh` skips the five-minute cache, for the Refresh button. */
export const getStatus = (fresh = false) => (fresh ? probe : runChecks)(buildTargets(projectsData));

async function fetchHistoryFile(): Promise<Response> {
  const repo = process.env.GITHUB_REPO || "ANAS727189/Anas_Portfolio";
  const token = githubReadToken();
  const options = { cache: "no-store" as const, signal: AbortSignal.timeout(8000) };
  if (token) {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/contents/${DATA_FILE}?ref=${DATA_BRANCH}`,
      { ...options, headers: { Accept: "application/vnd.github.raw+json", Authorization: `Bearer ${token}` } }
    );
    if (res.ok) return res;
  }
  // Public repositories need no token; also covers a token scoped to other repos.
  return fetch(`https://raw.githubusercontent.com/${repo}/${DATA_BRANCH}/${DATA_FILE}`, options);
}

// Errors throw so that a failed read is never cached.
async function readHistory(): Promise<HistoryState> {
  const res = await fetchHistoryFile();
  if (res.status === 404) return { state: "collecting" };
  if (!res.ok) throw new Error(`Status history returned ${res.status}`);
  const data: unknown = await res.json();
  if (!isHistory(data)) throw new Error("Status history had an unexpected shape");
  return { state: "ok", history: data };
}

const loadHistory = unstable_cache(readHistory, ["status-history"], { revalidate: STATUS_REVALIDATE_SECONDS });

export async function getHistory(fresh = false): Promise<HistoryState> {
  try {
    return await (fresh ? readHistory() : loadHistory());
  } catch (error) {
    console.warn("Status history unavailable:", error instanceof Error ? error.message : error);
    return { state: "unavailable" };
  }
}
