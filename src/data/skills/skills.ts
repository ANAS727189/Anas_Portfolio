// Content lives in ../content/skills.json and is edited from /admin.
import skillsJson from '../content/skills.json';

export interface SkillCategory {
  category: string;
  items: string[];
}

export const skillsData: SkillCategory[] = skillsJson;
