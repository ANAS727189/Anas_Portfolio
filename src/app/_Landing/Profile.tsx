import React from "react";
import GithubPage from "@/components/GithubPage";
import RepoPage from "@/components/RepoPage";
import LeetcodePage from "@/components/LeetcodePage";
import GithubCommitHistory from "@/components/GithubCommitHistory";
import { getContributionCalendar, getGitHubRepos, getGitHubUser, getMergedPullRequests } from "@/lib/github";
import { getLeetcodeStats } from "@/lib/leetcode";

const MainPage = async () => {
  const [user, repos, leetcode, calendar, pulls] = await Promise.all([
    getGitHubUser(),
    getGitHubRepos(),
    getLeetcodeStats(),
    getContributionCalendar(),
    getMergedPullRequests(),
  ]);

  return (
    <section className="bg-white dark:bg-black text-gray-900 dark:text-white py-12">
      <div className="max-w-6xl mx-auto px-4">
        <p className="text-lg text-blue-500 dark:text-blue-400 font-semibold">Developer</p>
        <h3 className="text-4xl font-bold mb-8 text-gray-900 dark:text-white">Analytics</h3>
        <GithubPage user={user} repos={repos} />
        <RepoPage repos={repos} />
        <GithubCommitHistory calendar={calendar} pulls={pulls} />
        <LeetcodePage stats={leetcode} repos={repos} />
      </div>
    </section>
  );
};

export default MainPage;
