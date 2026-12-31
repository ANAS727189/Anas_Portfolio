import type { Blog } from "@/types/blog";

/** The fields a blog list card renders. Keeps post bodies out of the list pages' payload. */
export type BlogCard = Pick<
  Blog,
  "slug" | "title" | "description" | "image" | "tags" | "date" | "author"
>;

export const toBlogCard = ({ slug, title, description, image, tags, date, author }: Blog): BlogCard => ({
  slug,
  title,
  description,
  image,
  tags,
  date,
  author,
});
