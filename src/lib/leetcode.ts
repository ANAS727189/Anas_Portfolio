import "server-only";
import { unstable_cache } from "next/cache";
import snapshot from "@/data/leetcode/snapshot.json";

export const LEETCODE_USERNAME = "Anas_Khan83";
export const LEETCODE_PROFILE_URL = `https://leetcode.com/u/${LEETCODE_USERNAME}/`;

const REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 6000;

export interface LeetcodeStats {
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking: number;
  reputation: number | null;
  contributionPoints: number | null;
  acceptanceRate: string | null;
  /** Set only when showing the committed snapshot instead of live data. */
  asOf?: string;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

const rows = (v: unknown) => (Array.isArray(v) ? v.filter(isObject) : []);

function acceptance(ac: unknown, total: unknown): string | null {
  const accepted = rows(ac).find((r) => r.difficulty === "All")?.submissions;
  const all = rows(total).find((r) => r.difficulty === "All")?.submissions;
  return isCount(accepted) && isCount(all) && all > 0
    ? `${((accepted / all) * 100).toFixed(1)}%`
    : null;
}

function validate(s: Record<keyof LeetcodeStats, unknown>): LeetcodeStats {
  if (
    !isCount(s.easySolved) ||
    !isCount(s.mediumSolved) ||
    !isCount(s.hardSolved) ||
    !isCount(s.ranking) ||
    s.ranking <= 0
  ) {
    throw new Error("LeetCode response had an unexpected shape");
  }
  return {
    easySolved: s.easySolved,
    mediumSolved: s.mediumSolved,
    hardSolved: s.hardSolved,
    ranking: s.ranking,
    reputation: isCount(s.reputation) ? s.reputation : null,
    contributionPoints: isCount(s.contributionPoints) ? s.contributionPoints : null,
    acceptanceRate: typeof s.acceptanceRate === "string" ? s.acceptanceRate : null,
  };
}

const QUERY = `query userStats($username: String!) {
  matchedUser(username: $username) {
    contributions { points }
    profile { ranking reputation }
    submitStats: submitStatsGlobal {
      acSubmissionNum { difficulty count submissions }
      totalSubmissionNum { difficulty count submissions }
    }
  }
}`;

// Both sources are public: never send them any credentials.
async function request(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} returned ${res.status}`);
  const data: unknown = await res.json();
  if (!isObject(data)) throw new Error("LeetCode response had an unexpected shape");
  return data;
}

async function fromLeetcode(): Promise<LeetcodeStats> {
  const body = await request("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Referer: LEETCODE_PROFILE_URL,
      "User-Agent": "Mozilla/5.0 (compatible; portfolio-site)",
    },
    body: JSON.stringify({ query: QUERY, variables: { username: LEETCODE_USERNAME } }),
  });
  const user = isObject(body.data) && isObject(body.data.matchedUser) ? body.data.matchedUser : {};
  const profile = isObject(user.profile) ? user.profile : {};
  const submit = isObject(user.submitStats) ? user.submitStats : {};
  const solved = (d: string) => rows(submit.acSubmissionNum).find((r) => r.difficulty === d)?.count;
  return validate({
    easySolved: solved("Easy"),
    mediumSolved: solved("Medium"),
    hardSolved: solved("Hard"),
    ranking: profile.ranking,
    reputation: profile.reputation,
    contributionPoints: isObject(user.contributions) ? user.contributions.points : null,
    acceptanceRate: acceptance(submit.acSubmissionNum, submit.totalSubmissionNum),
    asOf: undefined,
  });
}

async function fromAlfa(): Promise<LeetcodeStats> {
  const data = await request(
    `https://alfa-leetcode-api.onrender.com/userProfile/${LEETCODE_USERNAME}`,
    {}
  );
  const matched = isObject(data.matchedUserStats) ? data.matchedUserStats : {};
  return validate({
    easySolved: data.easySolved,
    mediumSolved: data.mediumSolved,
    hardSolved: data.hardSolved,
    ranking: data.ranking,
    reputation: data.reputation,
    contributionPoints: data.contributionPoint,
    acceptanceRate: acceptance(matched.acSubmissionNum, matched.totalSubmissionNum),
    asOf: undefined,
  });
}

async function loadStats(): Promise<LeetcodeStats> {
  try {
    return await fromLeetcode();
  } catch (error) {
    console.warn("LeetCode GraphQL failed:", error instanceof Error ? error.message : error);
    return fromAlfa();
  }
}

// Failures throw, so only good responses are cached (see lib/github.ts).
const cachedStats = unstable_cache(loadStats, ["leetcode-stats", LEETCODE_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});

export async function getLeetcodeStats(): Promise<LeetcodeStats> {
  try {
    return await cachedStats();
  } catch (error) {
    console.warn("LeetCode data unavailable:", error instanceof Error ? error.message : error);
    // Outside the cache, so the next render tries the live sources again.
    return { ...validate({ ...snapshot, asOf: snapshot.asOf }), asOf: snapshot.asOf };
  }
}
