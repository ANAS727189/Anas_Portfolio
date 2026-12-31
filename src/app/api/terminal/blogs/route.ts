import { NextResponse } from "next/server";
import { getAllBlogs } from "@/lib/blogs";

// Blog files can only be read on the server. Built once per deploy, which is when posts change.
export const dynamic = "force-static";

export async function GET() {
  const blogs = await getAllBlogs();
  return NextResponse.json(
    blogs.map(({ slug, title, description, date, tags }) => ({ slug, title, description, date, tags })),
  );
}
