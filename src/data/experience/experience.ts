// Content lives in ../content/experience.json and is edited from /admin.
import experienceJson from "../content/experience.json";

export interface ExperienceItem {
  companyName: string;
  logo?: string;
  link?: string;
  position: string;
  duration: string;
  type?: string;
  technologies: string[];
  description: string[];
}

export const experienceData = experienceJson as ExperienceItem[];
