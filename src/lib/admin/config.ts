import 'server-only';
import { adminGitHubToken, adminPassword, adminSessionSecret } from '@/lib/env';

export interface AdminConfig {
  password: string;
  secret: string;
  storage: { kind: 'github'; token: string; repo: string; branch: string } | { kind: 'local' };
}

/** Fails closed: anything missing or weak means no login and no writes. */
export function getAdminConfig(): { config: AdminConfig } | { problems: string[] } {
  const password = adminPassword();
  const secret = adminSessionSecret();
  const token = adminGitHubToken();
  const repo = process.env.GITHUB_REPO || 'ANAS727189/Anas_Portfolio';
  const branch = process.env.GITHUB_BRANCH || 'main';
  const development = process.env.NODE_ENV === 'development';

  const problems: string[] = [];
  if (password.length < 12) problems.push('ADMIN_PASSWORD must be set (at least 12 characters).');
  if (secret.length < 32) problems.push('ADMIN_SESSION_SECRET must be set (at least 32 random characters).');
  if (!token && !development) problems.push('GITHUB_ADMIN_TOKEN must be set so changes can be committed.');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) problems.push('GITHUB_REPO must look like owner/name.');
  if (problems.length) return { problems };

  return {
    config: { password, secret, storage: token ? { kind: 'github', token, repo, branch } : { kind: 'local' } },
  };
}
