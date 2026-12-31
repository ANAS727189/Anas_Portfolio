import { GITHUB_PROFILE_URL } from "@/lib/github";

export default function GithubUnavailable({ what = "GitHub data" }: { what?: string }) {
  return (
    <div className="rounded-2xl p-[1px] bg-gray-200 dark:bg-gray-800 mb-8">
      <div className="bg-white dark:bg-black rounded-2xl p-8 text-center">
        <p className="text-gray-700 dark:text-gray-300 font-medium">{what} is unavailable right now.</p>
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-2 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
        >
          View the GitHub profile
        </a>
      </div>
    </div>
  );
}
