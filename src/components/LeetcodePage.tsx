import React from "react";
import { Trophy, Star, GitFork, Target, Award, Users, TrendingUp } from "lucide-react";
import { LazyLeetcodeBar } from "@/components/charts/LazyCharts";
import type { GitHubRepo } from "@/lib/github";
import { LEETCODE_PROFILE_URL, type LeetcodeStats } from "@/lib/leetcode";

interface LeetcodePageProps {
  stats: LeetcodeStats | null;
  repos: GitHubRepo[] | null;
}

const LeetcodePage = ({ stats, repos }: LeetcodePageProps) => {
  const leetcodeProblemData = stats
    ? [
        { name: "Easy", solved: stats.easySolved, color: "#10B981" },
        { name: "Medium", solved: stats.mediumSolved, color: "#F59E0B" },
        { name: "Hard", solved: stats.hardSolved, color: "#EF4444" },
      ]
    : [];

  const totalStars = repos ? repos.reduce((acc, repo) => acc + repo.stars, 0) : "—";
  const totalForks = repos ? repos.reduce((acc, repo) => acc + repo.forks, 0) : "—";

  return (
    <>
      {/* LeetCode Problems Chart */}
      <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-gray-800 mb-8">
        <div className="bg-white dark:bg-black rounded-2xl p-6 h-full">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="w-5 h-5 text-blue-500" />
            <h4 className="text-xl font-semibold text-gray-900 dark:text-white">LeetCode Progress</h4>
          </div>
          {stats ? (
            <>
              <div className="h-64">
                <LazyLeetcodeBar data={leetcodeProblemData} />
              </div>
              {stats.asOf && (
                <p className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
                  Live LeetCode data could not be loaded. These figures are as of{' '}
                  {new Date(stats.asOf).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })}.{' '}
                  <a href={LEETCODE_PROFILE_URL} target="_blank" rel="noopener noreferrer" className="underline">
                    View the profile
                  </a>
                </p>
              )}
            </>
          ) : (
            <div className="py-8 text-center">
              <p className="text-gray-700 dark:text-gray-300 font-medium">LeetCode data is unavailable right now.</p>
              <a
                href={LEETCODE_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
              >
                View the LeetCode profile
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-gray-800">
        <div className="bg-white dark:bg-black rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <h4 className="text-xl font-semibold text-gray-900 dark:text-white">Detailed Metrics</h4>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            <div className="text-center">
              <Star className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">{totalStars}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Total Stars</div>
            </div>
            <div className="text-center">
              <GitFork className="w-6 h-6 text-blue-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">{totalForks}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Total Forks</div>
            </div>
            <div className="text-center">
              <Target className="w-6 h-6 text-green-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">
                {stats ? `#${stats.ranking.toLocaleString('en-US')}` : '—'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">LC Ranking</div>
            </div>
            <div className="text-center">
              <Award className="w-6 h-6 text-purple-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">
                {stats?.acceptanceRate ?? '—'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Success Rate</div>
            </div>
            <div className="text-center">
              <Trophy className="w-6 h-6 text-orange-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">
                {stats?.contributionPoints?.toLocaleString('en-US') ?? '—'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Contribution</div>
            </div>
            <div className="text-center">
              <Users className="w-6 h-6 text-indigo-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-white">
                {stats?.reputation ?? '—'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Reputation</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LeetcodePage;
