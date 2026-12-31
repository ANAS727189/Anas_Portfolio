// Typed view of site.json (edited from /admin). Without these types, emptying a
// list in the admin turns it into `never[]` and the production build fails.
import siteJson from './site.json';

export interface SiteContent {
  hero: {
    name: string;
    headline: string;
    avatar: string;
    intro: string;
    outro: string;
    resumeUrl: string;
    highlights: { icon: string; text: string }[];
    techBadges: { label: string; alt: string; src: string }[];
  };
  about: { name: string; image: string; description: string };
  contact: { email: string; phone: string };
  socials: { label: string; href: string }[];
}

const site: SiteContent = siteJson;
export default site;
