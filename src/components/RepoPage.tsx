import React from "react";
import RepoAnalytics from "@/components/RepoAnalytics";
import GithubUnavailable from "@/components/GithubUnavailable";
import type { GitHubRepo } from "@/lib/github";

interface LanguageData {
  name: string;
  value: number;
  color: string;
  stars: number;
  forks: number;
}

interface TechCategory {
  name: string;
  languages: string[];
  count: number;
  percentage: number;
  color: string;
}

function getLanguageColor(language: string): string {
  const colors: { [key: string]: string } = {
    JavaScript: "#f7df1e",
    TypeScript: "#3178c6",
    Python: "#3776ab",
    HTML: "#e34c26",
    CSS: "#1572b6",
    Java: "#ed8b00",
    PHP: "#777bb4",
    "C++": "#00599c",
    C: "#a8b9cc",
    Ruby: "#701516",
    Go: "#00add8",
    Rust: "#dea584",
    Swift: "#fa7343",
    Kotlin: "#a97bff",
    Vue: "#4fc08d",
    React: "#61dafb",
    Angular: "#dd0031",
    Dart: "#0175c2",
    Scala: "#c22d40",
    Shell: "#89e051",
    Dockerfile: "#384d54",
    SCSS: "#c6538c",
    Solidity: "#363636",
    default: "#6b7280",
  };
  return colors[language] || colors.default;
}

const RepoPage = ({ repos }: { repos: GitHubRepo[] | null }) => {
  if (!repos) return <GithubUnavailable what="Repository analytics" />;

  // Enhanced statistics calculations
  const totalStars = repos.reduce((acc, repo) => acc + repo.stars, 0);
  const totalForks = repos.reduce((acc, repo) => acc + repo.forks, 0);
  const totalSize = repos.reduce((acc, repo) => acc + (repo.size || 0), 0);
  const avgStarsPerRepo = repos.length > 0 ? (totalStars / repos.length).toFixed(1) : "0";

  // Most starred repository
  const topRepo = repos.reduce((prev, current) => 
    (prev.stars > current.stars) ? prev : current, 
    repos[0] || { name: "N/A", stars: 0 }
  );

  // Recently active repositories (last 30 days)
  const recentlyActive = repos.filter(repo => {
    const pushDate = new Date(repo.pushedAt);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return pushDate > thirtyDaysAgo;
  }).length;

  // Language statistics with enhanced data
  const languageStats = repos.reduce((acc: { [key: string]: LanguageData }, repo) => {
    if (repo.language) {
      if (!acc[repo.language]) {
        acc[repo.language] = {
          name: repo.language,
          value: 0,
          color: getLanguageColor(repo.language),
          stars: 0,
          forks: 0
        };
      }
      acc[repo.language].value += 1;
      acc[repo.language].stars += repo.stars;
      acc[repo.language].forks += repo.forks;
    }
    return acc;
  }, {});

  const languageChartData = Object.values(languageStats)
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  // Technology categories
  const techCategories: TechCategory[] = [
    {
      name: "Frontend",
      languages: ["JavaScript", "TypeScript", "HTML", "CSS", "Vue", "React", "Angular", "SCSS"],
      count: 0,
      percentage: 0,
      color: "#3b82f6"
    },
    {
      name: "Backend",
      languages: ["Python", "Java", "PHP", "Go", "Ruby", "C++", "C", "Rust"],
      count: 0,
      percentage: 0,
      color: "#10b981"
    },
    {
      name: "Mobile",
      languages: ["Swift", "Kotlin", "Dart"],
      count: 0,
      percentage: 0,
      color: "#f59e0b"
    },
    {
      name: "DevOps",
      languages: ["Shell", "Dockerfile"],
      count: 0,
      percentage: 0,
      color: "#8b5cf6"
    },
    {
      name: "Blockchain",
      languages: ["Solidity"],
      count: 0,
      percentage: 0,
      color: "#ef4444"
    }
  ];

  // Calculate category counts
  techCategories.forEach(category => {
    category.count = repos.filter(repo => 
      repo.language && category.languages.includes(repo.language)
    ).length;
    category.percentage = repos.length > 0 ? (category.count / repos.length) * 100 : 0;
  });

  const filteredCategories = techCategories.filter(cat => cat.count > 0);

  // Timeline data (repos created over time)
  const timelineData = repos.reduce((acc: { [key: string]: number }, repo) => {
    const year = new Date(repo.createdAt).getUTCFullYear().toString();
    acc[year] = (acc[year] || 0) + 1;
    return acc;
  }, {});

  const timelineChartData = Object.entries(timelineData)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([year, count]) => ({ year, count }));

  return (
    <RepoAnalytics
      summary={{
        totalRepos: repos.length,
        languageCount: Object.keys(languageStats).length,
        totalStars,
        recentlyActive,
        topRepo: { name: topRepo.name, stars: topRepo.stars },
        avgStarsPerRepo,
        totalSize,
      }}
      languageChartData={languageChartData.map(({ name, value, color, stars }) => ({ name, value, color, stars }))}
      filteredCategories={filteredCategories.map(({ name, count, percentage, color }) => ({ name, count, percentage, color }))}
      timelineChartData={timelineChartData}
    />
  );
};

export default RepoPage;
