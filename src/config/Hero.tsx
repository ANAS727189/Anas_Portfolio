// Content lives in ../data/content/site.json and is edited from /admin.
import { Linkedin, Github, Twitter, Mail } from "lucide-react";
import site from "../data/content/site";

export const techBadges = site.hero.techBadges;

export const heroConfig = {
  name: site.hero.name,
  title: `A ${site.hero.headline}`,
  avatar: site.hero.avatar,
  buttons: [
    {
      variant: 'outline',
      text: 'Resume / CV',
      href: site.hero.resumeUrl,
      icon: 'CV',
    },
    {
      variant: 'default',
      text: 'Get in touch',
      href: '/contact',
      icon: 'Chat',
    },
  ],
};

const socialStyles = {
  LinkedIn: { icon: Linkedin, hoverColor: "hover:text-[#0077B5]" },
  GitHub: { icon: Github, hoverColor: "hover:text-blue-500" },
  Twitter: { icon: Twitter, hoverColor: "hover:text-[#1DA1F2]" },
  Email: { icon: Mail, hoverColor: "hover:text-blue-400" },
};

export const socialLinks = site.socials.map(({ label, href }) => ({
  href,
  label,
  ...socialStyles[label as keyof typeof socialStyles],
}));
