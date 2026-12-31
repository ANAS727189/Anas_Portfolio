import React from "react";
import { MapPin, Calendar, Code, Star, GitFork, Users } from "lucide-react";
import Image from "next/image";
import { GITHUB_PROFILE_URL, type GitHubRepo, type GitHubUser } from "@/lib/github";

interface GithubPageProps {
  user: GitHubUser | null;
  repos: GitHubRepo[] | null;
}

const GithubPage = ({ user, repos }: GithubPageProps) => {
  // Only real numbers are listed; a failed request drops its stats instead of showing 0.
  const stats = [
    ...(user
      ? [{ value: user.publicRepos, label: "Repositories", icon: <Code className="w-4 h-4" />, color: "text-blue-500" }]
      : []),
    ...(repos
      ? [
          { value: repos.reduce((sum, repo) => sum + repo.stars, 0), label: "Total Stars", icon: <Star className="w-4 h-4" />, color: "text-yellow-500" },
          { value: repos.reduce((sum, repo) => sum + repo.forks, 0), label: "Total Forks", icon: <GitFork className="w-4 h-4" />, color: "text-green-500" },
        ]
      : []),
    ...(user
      ? [{ value: user.followers, label: "Followers", icon: <Users className="w-4 h-4" />, color: "text-purple-500" }]
      : []),
  ];

  return (
    <section className="bg-white dark:bg-black text-gray-900 dark:text-white py-12">
        {/* <p className="text-lg text-blue-500 dark:text-blue-400 font-semibold">Open Source</p>
        <h3 className="text-4xl font-bold mb-8 text-gray-900 dark:text-white">GitHub Profile</h3> */}

        <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-black">
          <div className="bg-white dark:bg-black rounded-2xl p-8 shadow-md dark:shadow-none border border-transparent">
            <div className="flex flex-col lg:flex-row items-start gap-8">
              {/* Profile Image */}
              {user && (
                <div className="relative shrink-0">
                  <div className="relative w-32 h-32">
                    <Image
                      src={user.avatarUrl}
                      alt="GitHub Profile"
                      fill
                      className="rounded-2xl object-cover"
                    />
                    <div className="absolute -bottom-2 -right-2 bg-blue-500 rounded-full p-2 ring-4 ring-white dark:ring-black">
                      <Code className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              )}

              {/* Profile Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <h4 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {user?.name || "Anas Khan"}
                  </h4>
                  <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">
                    {user?.bio || "Software Engineer & Open Source Contributor"}
                  </p>
                </div>

                {/* Location and Join Date */}
                {user && (
                  <div className="flex flex-wrap gap-4 text-gray-600 dark:text-gray-400">
                    {user.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        <span>{user.location}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-500" />
                      <span>On GitHub since {new Date(user.createdAt).getUTCFullYear()}</span>
                    </div>
                  </div>
                )}

                {(!user || !repos) && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {user || repos ? "Some GitHub data" : "GitHub data"} is unavailable right now.
                  </p>
                )}

                {/* GitHub Stats */}
                {stats.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                    {stats.map((stat, index) => (
                      <div key={index} className="text-center">
                        <div className={`text-2xl font-bold ${stat.color} flex items-center justify-center gap-2`}>
                          {stat.icon}
                          {stat.value}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* GitHub Link */}
                <div className="pt-4">
                  <a
                    href={GITHUB_PROFILE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 transition-colors font-medium text-md"
                  >
                    <Code className="w-6 h-6" />
                    View GitHub
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
    </section>
  );
};

export default GithubPage;
