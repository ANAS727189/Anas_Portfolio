import React from "react";
import { GitMerge } from "lucide-react";
import {
  GITHUB_PROFILE_URL,
  type ContributionCalendar,
  type ContributionDay,
  type MergedPullRequests,
} from "@/lib/github";

const LEVEL_CLASS = [
  "bg-gray-100 dark:bg-gray-800/70",
  "bg-blue-200 dark:bg-blue-950",
  "bg-blue-400 dark:bg-blue-800",
  "bg-blue-600 dark:bg-blue-600",
  "bg-blue-800 dark:bg-blue-400",
];

const SHOWN_PULLS = 6;

const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function summarise(days: ContributionDay[]) {
  let longest = 0;
  let run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // An empty today does not end a streak that was alive yesterday.
  let index = days.length - 1;
  if (days[index]?.count === 0) index -= 1;
  let current = 0;
  while (index >= 0 && days[index].count > 0) {
    current += 1;
    index -= 1;
  }
  return { longest, current, active: days.filter((day) => day.count > 0).length };
}

function Calendar({ calendar }: { calendar: ContributionCalendar }) {
  const days = calendar.weeks.flat();
  const { longest, current, active } = summarise(days);
  const stats = [
    { value: calendar.total, label: "Contributions" },
    { value: active, label: "Active days" },
    { value: current, label: "Current streak (days)" },
    { value: longest, label: "Longest streak (days)" },
  ];

  return (
    <>
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse">
            <dt className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</dt>
            <dd className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
              {stat.value.toLocaleString("en-US")}
            </dd>
          </div>
        ))}
      </dl>

      {/* rtl on the scroller makes narrow screens open on the newest weeks. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Contribution calendar, scrolls sideways"
        className="overflow-x-auto pb-2 [direction:rtl] rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
      >
        <div
          role="img"
          aria-label={`${plural(calendar.total, "contribution")} in the last year, on ${plural(active, "day")}`}
          className="flex gap-[3px] w-max min-w-full [direction:ltr]"
        >
          {calendar.weeks.map((week, weekIndex) => {
            const month = week[0]?.date.slice(0, 7);
            const previous = calendar.weeks[weekIndex - 1]?.[0]?.date.slice(0, 7);
            const offset = week[0] ? new Date(week[0].date).getUTCDay() : 0;
            return (
              <div key={week[0]?.date ?? weekIndex} className="flex flex-1 min-w-[11px] flex-col gap-[3px]">
                <span className="h-4 w-0 whitespace-nowrap text-[10px] leading-4 text-gray-500 dark:text-gray-400">
                  {weekIndex > 0 && weekIndex < calendar.weeks.length - 2 && month !== previous
                    ? formatDate(week[0].date, { month: "short" })
                    : ""}
                </span>
                {/* The first week can start mid-week. */}
                {Array.from({ length: offset }, (_, i) => (
                  <span key={i} className="aspect-square" />
                ))}
                {week.map((day) => (
                  <span
                    key={day.date}
                    title={`${formatDate(day.date, { day: "numeric", month: "short", year: "numeric" })}: ${plural(day.count, "contribution")}`}
                    className={`aspect-square rounded-[2px] ${LEVEL_CLASS[day.level]}`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-1 flex items-center justify-end gap-1 text-xs text-gray-500 dark:text-gray-400" aria-hidden="true">
        Less
        {LEVEL_CLASS.map((level) => (
          <span key={level} className={`h-[10px] w-[10px] rounded-[2px] ${level}`} />
        ))}
        More
      </div>
    </>
  );
}

function PullRequests({ pulls }: { pulls: MergedPullRequests }) {
  return (
    <div className="mt-8 border-t border-gray-200 dark:border-gray-800 pt-6">
      <h5 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-white">
        <GitMerge className="h-4 w-4 text-purple-500" aria-hidden="true" />
        Merged into other people&apos;s repositories
      </h5>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {plural(pulls.externalCount, "public pull request")} merged there, plus {pulls.ownCount} in my own repositories.
      </p>
      {pulls.external.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {pulls.external.slice(0, SHOWN_PULLS).map((pull) => (
            <li key={pull.url} className="min-w-0">
              <a
                href={pull.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block h-full rounded-lg border border-gray-200 dark:border-gray-800 p-3 transition-colors hover:border-purple-400 dark:hover:border-purple-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                <span className="block truncate text-xs font-semibold text-purple-600 dark:text-purple-400">{pull.repo}</span>
                <span className="mt-0.5 block break-words text-sm text-gray-900 dark:text-white">{pull.title}</span>
                <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                  Merged {formatDate(pull.mergedAt, { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Props {
  calendar: ContributionCalendar | null;
  pulls: MergedPullRequests | null;
}

const GitHubCommitHistory = ({ calendar, pulls }: Props) => (
  <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-black p-5 sm:p-8 mb-8 mt-12">
    <h4 className="text-2xl font-bold text-gray-900 dark:text-white">Contribution Activity</h4>
    <p className="mb-6 mt-1 text-gray-600 dark:text-gray-400">The last year on GitHub.</p>
    {calendar ? (
      <Calendar calendar={calendar} />
    ) : (
      <p className="text-gray-700 dark:text-gray-300">
        The contribution calendar is unavailable right now.{" "}
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-500 hover:text-blue-600 dark:text-blue-400"
        >
          See it on GitHub
        </a>
      </p>
    )}
    {pulls && <PullRequests pulls={pulls} />}
  </div>
);

export default GitHubCommitHistory;
