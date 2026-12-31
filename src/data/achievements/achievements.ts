// Content lives in ../content/achievements.json and is edited from /admin.
import achievementsJson from '../content/achievements.json';

export interface AchievementItem {
  title: string;
  description: string;
  badge?: 'Hackathon' | 'Competitive' | 'Organiser';
}

export const achievementsData = achievementsJson as AchievementItem[];
