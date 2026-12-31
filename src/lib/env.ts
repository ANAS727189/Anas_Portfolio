import 'server-only';

// Each setting is accepted under more than one name. The first non-empty one wins.
const first = (...values: (string | undefined)[]) => values.find(Boolean) ?? '';

export const githubReadToken = () =>
  first(process.env.GITHUB_TOKEN, process.env.NEXT_GITHUB_TOKEN, process.env.NEXT_PUBLIC_GITHUB_TOKEN);

export const adminPassword = () =>
  first(process.env.ADMIN_PASSWORD, process.env.NEXT_ADMIN_PASSWORD, process.env['NEXT-ADMIN_PASSWORD']);

export const adminSessionSecret = () =>
  first(process.env.ADMIN_SESSION_SECRET, process.env.NEXT_ADMIN_SESSION_SECRET, process.env.NEXT_ADMIN_SECRET);

export const adminGitHubToken = () =>
  first(process.env.GITHUB_ADMIN_TOKEN, process.env.NEXT_ADMIN_GITHUB_TOKEN, process.env.NEXT_GITHUB_ADMIN_TOKEN);
