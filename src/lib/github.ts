import "server-only";
import { unstable_cache } from "next/cache";
import { githubReadToken } from "@/lib/env";

export const GITHUB_USERNAME = "ANAS727189";
export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;

const REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 8000;
const MAX_REPO_PAGES = 3; // 100 repos per page

export interface GitHubUser {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  avatarUrl: string;
  createdAt: string;
  publicRepos: number;
  followers: number;
}

export interface GitHubRepo {
  name: string;
  stars: number;
  forks: number;
  language: string | null;
  createdAt: string;
  pushedAt: string;
  size: number;
}

async function githubGet(path: string): Promise<unknown> {
  const token = githubReadToken();
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    // Caching is done by unstable_cache around the parsed result.
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GitHub API returned ${res.status} for ${path}`);
  return res.json();
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const text = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

async function loadUser(): Promise<GitHubUser> {
  const data = await githubGet(`/users/${GITHUB_USERNAME}`);
  if (
    !isObject(data) ||
    typeof data.login !== "string" ||
    typeof data.avatar_url !== "string" ||
    typeof data.created_at !== "string" ||
    !isCount(data.public_repos) ||
    !isCount(data.followers)
  ) {
    throw new Error("GitHub user response had an unexpected shape");
  }
  return {
    login: data.login,
    name: text(data.name),
    bio: text(data.bio),
    location: text(data.location),
    avatarUrl: data.avatar_url,
    createdAt: data.created_at,
    publicRepos: data.public_repos,
    followers: data.followers,
  };
}

function parseRepo(repo: unknown): GitHubRepo {
  if (
    !isObject(repo) ||
    typeof repo.name !== "string" ||
    typeof repo.created_at !== "string" ||
    !isCount(repo.stargazers_count) ||
    !isCount(repo.forks_count)
  ) {
    throw new Error("GitHub repo response had an unexpected shape");
  }
  return {
    name: repo.name,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: text(repo.language),
    createdAt: repo.created_at,
    pushedAt: text(repo.pushed_at) ?? text(repo.updated_at) ?? repo.created_at,
    size: isCount(repo.size) ? repo.size : 0,
  };
}

async function loadRepos(): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const data = await githubGet(
      `/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated&page=${page}`
    );
    if (!Array.isArray(data)) throw new Error("GitHub repos response was not a list");
    repos.push(...data.map(parseRepo));
    if (data.length < 100) break;
  }
  return repos;
}

/*
 * Failure handling: the loaders throw on any non-OK, timed-out or malformed
 * response, so unstable_cache never stores a failure.
 *  - A good value is already cached: a failed refresh keeps serving it.
 *  - Nothing cached yet (e.g. first build): the getter returns null and the UI
 *    says the data is unavailable. The page retries on its next revalidation.
 */
const cachedUser = unstable_cache(loadUser, ["github-user", GITHUB_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});
const cachedRepos = unstable_cache(loadRepos, ["github-repos", GITHUB_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});

async function orNull<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    console.warn("GitHub data unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}

export const getGitHubUser = () => orNull(cachedUser);
export const getGitHubRepos = () => orNull(cachedRepos);

// Contribution calendar and merged pull requests need the GraphQL API, which
// requires a token. Without one these return null and the UI says so.

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ContributionCalendar {
  total: number;
  weeks: ContributionDay[][];
}

export interface MergedPullRequest {
  title: string;
  url: string;
  repo: string;
  mergedAt: string;
}

export interface MergedPullRequests {
  /** Public merged PRs to repositories owned by someone else. */
  externalCount: number;
  external: MergedPullRequest[];
  ownCount: number;
}

const LEVELS: Record<string, ContributionDay["level"]> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

async function githubGraphql(query: string, variables: Record<string, string>): Promise<Record<string, unknown>> {
  const token = githubReadToken();
  if (!token) throw new Error("GITHUB_TOKEN is not set");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL returned ${res.status}`);
  const body: unknown = await res.json();
  if (!isObject(body) || body.errors || !isObject(body.data)) {
    throw new Error("GitHub GraphQL request failed");
  }
  return body.data;
}

async function loadCalendar(): Promise<ContributionCalendar> {
  const data = await githubGraphql(
    `query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks { contributionDays { date contributionCount contributionLevel } }
          }
        }
      }
    }`,
    { login: GITHUB_USERNAME }
  );
  const user = data.user;
  const collection = isObject(user) ? user.contributionsCollection : null;
  const calendar = isObject(collection) ? collection.contributionCalendar : null;
  if (!isObject(calendar) || !isCount(calendar.totalContributions) || !Array.isArray(calendar.weeks)) {
    throw new Error("GitHub calendar response had an unexpected shape");
  }
  const weeks = calendar.weeks.map((week: unknown) => {
    if (!isObject(week) || !Array.isArray(week.contributionDays)) {
      throw new Error("GitHub calendar week had an unexpected shape");
    }
    return week.contributionDays.map((day: unknown): ContributionDay => {
      if (!isObject(day) || typeof day.date !== "string" || !isCount(day.contributionCount)) {
        throw new Error("GitHub calendar day had an unexpected shape");
      }
      return {
        date: day.date,
        count: day.contributionCount,
        level: LEVELS[String(day.contributionLevel)] ?? 0,
      };
    });
  });
  return { total: calendar.totalContributions, weeks };
}

async function loadMergedPullRequests(): Promise<MergedPullRequests> {
  // is:public matters: a token may also see private repositories.
  const base = `author:${GITHUB_USERNAME} is:pr is:merged is:public`;
  const data = await githubGraphql(
    `query($external: String!, $own: String!) {
      external: search(query: $external, type: ISSUE, first: 50) {
        issueCount
        nodes { ... on PullRequest { title url mergedAt repository { nameWithOwner } } }
      }
      own: search(query: $own, type: ISSUE, first: 1) { issueCount }
    }`,
    {
      external: `${base} -user:${GITHUB_USERNAME} sort:updated-desc`,
      own: `${base} user:${GITHUB_USERNAME}`,
    }
  );
  const { external, own } = data;
  if (
    !isObject(external) ||
    !isObject(own) ||
    !isCount(external.issueCount) ||
    !isCount(own.issueCount) ||
    !Array.isArray(external.nodes)
  ) {
    throw new Error("GitHub search response had an unexpected shape");
  }
  const list: MergedPullRequest[] = [];
  for (const node of external.nodes) {
    if (
      isObject(node) &&
      typeof node.title === "string" &&
      typeof node.url === "string" &&
      node.url.startsWith("https://github.com/") &&
      typeof node.mergedAt === "string" &&
      isObject(node.repository) &&
      typeof node.repository.nameWithOwner === "string"
    ) {
      list.push({ title: node.title, url: node.url, mergedAt: node.mergedAt, repo: node.repository.nameWithOwner });
    }
  }
  list.sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
  return { externalCount: external.issueCount, external: list, ownCount: own.issueCount };
}

const cachedCalendar = unstable_cache(loadCalendar, ["github-calendar", GITHUB_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});
const cachedPulls = unstable_cache(loadMergedPullRequests, ["github-merged-prs", GITHUB_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});

export const getContributionCalendar = async () =>
  githubReadToken() ? orNull(cachedCalendar) : null;
export const getMergedPullRequests = async () =>
  githubReadToken() ? orNull(cachedPulls) : null;
