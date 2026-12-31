'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Code2 } from 'lucide-react';
import { getBlogTechIcon } from '@/config/blogIcons';
import type { BlogCard } from '@/lib/blog-card';

interface ClientBlogProps {
  blogs: BlogCard[];
}

export default function ClientBlog({ blogs }: ClientBlogProps) {
  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
        {blogs.map((blog) => (
          <Link href={`/blogs/${blog.slug}`} key={blog.slug}>
            <div className="rounded-2xl p-[1px] hover:scale-[1.02] transition-transform duration-200 bg-gray-200 dark:bg-black">
              <div className="bg-white dark:bg-black rounded-2xl overflow-hidden flex flex-col h-full shadow-md dark:shadow-none border border-transparent dark:border-gray-700">
                {blog.image && (
                  <div className="relative w-full h-48">
                    <Image
                      src={blog.image}
                      alt={blog.title}
                      fill
                      sizes="(min-width: 1280px) 640px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="p-6 flex flex-col flex-grow">
                  {/* Title and Date */}
                  <div className="mb-3">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="text-2xl font-semibold text-gray-900 dark:text-white leading-tight">
                        {blog.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                      <span>By {blog.author}</span>
                      <span>•</span>
                      <time dateTime={blog.date}>
                        {new Date(blog.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </time>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-gray-600 dark:text-gray-400 text-md mb-4 flex-grow leading-relaxed">
                    {blog.description}
                  </p>

                  {/* Tags */}
                  <div className="mt-auto">
                    <p className="text-gray-700 dark:text-gray-300 text-md font-medium mb-2">Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {blog.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="bg-gray-100 dark:bg-gray-800 text-md px-2.5 py-1 rounded-md text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
                        >
                          {getBlogTechIcon(tag) || <Code2 size={16} className="text-gray-500 dark:text-gray-400" />}
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/blogs">
          <Button
            variant="outline"
            className="text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Show all blogs
          </Button>
        </Link>
      </div>
    </>
  );
}