// Content lives in ../content/open-source.json and is edited from /admin.
import contributionsJson from '../content/open-source.json';

export interface OpenSourceContribution {
  project: string;
  description: string;
  merged: number;
  open: number;
  highlights: string[];
  link: string;
}

export const openSourceContributions: OpenSourceContribution[] = contributionsJson;
