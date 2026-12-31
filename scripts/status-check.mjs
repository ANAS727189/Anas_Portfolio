// Checks every project link and appends the result to status.json on the
// status-data branch. No dependencies.
//
// In GitHub Actions: GITHUB_TOKEN and GITHUB_REPOSITORY are required.
// DRY_RUN=1 runs the checks and prints the result without writing anything.
import { readFile } from "node:fs/promises";
import { appendRun, buildTargets, checkUrl, isHistory, DATA_BRANCH, DATA_FILE } from "../src/lib/status/core.mjs";

const PROJECTS_FILE = new URL("../src/data/content/projects.json", import.meta.url);

const { GITHUB_TOKEN, GITHUB_REPOSITORY, DRY_RUN } = process.env;
const RETRY_DELAY_MS = Number(process.env.RETRY_DELAY_MS ?? 5000);

async function api(path, { method = "GET", body, accept = "application/vnd.github+json", allow = [] } = {}) {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}${path}`, {
    method,
    headers: {
      Accept: accept,
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "User-Agent": "portfolio-status-check",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  if (allow.includes(res.status)) return null;
  if (!res.ok) throw new Error(`GitHub ${method} ${path} returned ${res.status}`);
  return res.json();
}

async function check(target) {
  const first = await checkUrl(target.url, 15_000);
  if (first.code !== 0) return first;
  // Retry with a longer wait so a cold start or one-off blip is not an outage.
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return checkUrl(target.url, 45_000);
}

async function readHistory() {
  const ref = await api(`/git/ref/heads/${DATA_BRANCH}`, { allow: [404] });
  if (!ref) return { exists: false, history: null };
  const data = await api(`/contents/${DATA_FILE}?ref=${DATA_BRANCH}`, {
    accept: "application/vnd.github.raw+json",
    allow: [404],
  });
  // Stop rather than overwrite a file that cannot be understood.
  if (data && !isHistory(data)) throw new Error(`${DATA_FILE} on ${DATA_BRANCH} has an unexpected shape`);
  return { exists: true, history: data };
}

// The branch is always a single parentless commit, so the repository does not grow.
async function writeHistory(history, exists) {
  const file = (path, content) => ({ path, mode: "100644", type: "blob", content });
  const tree = await api("/git/trees", {
    method: "POST",
    body: {
      tree: [
        file(DATA_FILE, JSON.stringify(history)),
        // Vercel reads vercel.json from the pushed branch.
        file("vercel.json", JSON.stringify({ git: { deploymentEnabled: false } })),
      ],
    },
  });
  const commit = await api("/git/commits", {
    method: "POST",
    body: { message: `status: ${history.updatedAt}`, tree: tree.sha, parents: [] },
  });
  if (exists) {
    await api(`/git/refs/heads/${DATA_BRANCH}`, { method: "PATCH", body: { sha: commit.sha, force: true } });
  } else {
    await api("/git/refs", { method: "POST", body: { ref: `refs/heads/${DATA_BRANCH}`, sha: commit.sha } });
  }
}

async function main() {
  const projects = JSON.parse(await readFile(PROJECTS_FILE, "utf8"));
  if (!Array.isArray(projects)) throw new Error("projects.json is not an array");
  const targets = buildTargets(projects);
  if (!targets.length) throw new Error("No links to check");

  const run = await Promise.all(targets.map(async (target) => ({ ...target, result: await check(target) })));
  for (const { title, result } of run) {
    console.log(`${["DOWN", "SLOW", "UP  "][result.code]} ${title}${result.reason ? ` (${result.reason})` : ""}`);
  }
  // No HTTP response from anything points at the runner's network, not the sites.
  if (run.length > 2 && run.every(({ result }) => result.code === 0 && result.http === null)) {
    throw new Error("Every request failed without a response; nothing recorded");
  }

  if (DRY_RUN) {
    console.log(JSON.stringify(appendRun(null, run, new Date())));
    return;
  }
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) throw new Error("GITHUB_TOKEN and GITHUB_REPOSITORY are required");

  const { exists, history: previous } = await readHistory();
  const history = appendRun(previous, run, new Date());
  await writeHistory(history, exists);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
