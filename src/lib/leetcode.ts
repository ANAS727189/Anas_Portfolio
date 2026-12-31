import "server-only";
import { unstable_cache } from "next/cache";

export const LEETCODE_USERNAME = "Anas_Khan83";
export const LEETCODE_PROFILE_URL = `https://leetcode.com/u/${LEETCODE_USERNAME}/`;

const REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 8000;

export interface LeetcodeStats {
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  ranking: number;
  reputation: number | null;
  contributionPoints: number | null;
  acceptanceRate: string | null;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function firstSubmissions(list: unknown): number | null {
  if (!Array.isArray(list) || !isObject(list[0])) return null;
  return isCount(list[0].submissions) ? list[0].submissions : null;
}

async function loadStats(): Promise<LeetcodeStats> {
  // Third-party API: never send it any credentials.
  const res = await fetch(
    `https://alfa-leetcode-api.onrender.com/userProfile/${LEETCODE_USERNAME}`,
    { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) }
  );
  if (!res.ok) throw new Error(`LeetCode API returned ${res.status}`);

  const data: unknown = await res.json();
  if (
    !isObject(data) ||
    !isCount(data.easySolved) ||
    !isCount(data.mediumSolved) ||
    !isCount(data.hardSolved) ||
    !isCount(data.ranking) ||
    data.ranking <= 0
  ) {
    throw new Error("LeetCode response had an unexpected shape");
  }

  const matched = isObject(data.matchedUserStats) ? data.matchedUserStats : {};
  const accepted = firstSubmissions(matched.acSubmissionNum);
  const total = firstSubmissions(matched.totalSubmissionNum);

  return {
    easySolved: data.easySolved,
    mediumSolved: data.mediumSolved,
    hardSolved: data.hardSolved,
    ranking: data.ranking,
    reputation: isCount(data.reputation) ? data.reputation : null,
    contributionPoints: isCount(data.contributionPoint) ? data.contributionPoint : null,
    acceptanceRate:
      accepted !== null && total ? `${((accepted / total) * 100).toFixed(1)}%` : null,
  };
}

// Failures throw, so only good responses are cached (see lib/github.ts).
const cachedStats = unstable_cache(loadStats, ["leetcode-stats", LEETCODE_USERNAME], {
  revalidate: REVALIDATE_SECONDS,
});

export async function getLeetcodeStats(): Promise<LeetcodeStats | null> {
  try {
    return await cachedStats();
  } catch (error) {
    console.warn("LeetCode data unavailable:", error instanceof Error ? error.message : error);
    return null;
  }
}
