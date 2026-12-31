import 'server-only';
import matter from 'gray-matter';
import { serialize } from 'next-mdx-remote/serialize';
import { blogMdxOptions } from '@/lib/blogs';
import { blogSchema, validate, ValidationError } from './schema';

export interface BlogDraft {
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  image?: string;
  isPublished: boolean;
  body: string;
}

const TAGS = new Set(
  ('a abbr b blockquote br code del details div em figcaption figure h1 h2 h3 h4 h5 h6 hr i img kbd li mark ol p pre s ' +
    'small span strong sub summary sup table tbody td th thead tr u ul').split(' ')
);
const HTML_ATTRIBUTES = new Set(['href', 'src', 'alt', 'title', 'width', 'height', 'id', 'className', 'open', 'colSpan', 'rowSpan']);
const VOID_TAGS = new Set(['br', 'hr', 'img']);

const safeUrl = (value: string) => {
  // Browsers ignore control characters and spaces inside a scheme.
  const compact = value.replace(/[\u0000- ]/g, '');
  return !/^[a-z][a-z0-9+.-]*:/i.test(compact) || /^(?:https?|mailto|tel):/i.test(compact);
};

/**
 * MDX is code. Posts may use Markdown, a few HTML tags, <Callout> and <CodeBlock>;
 * imports, exports and {expressions} are refused. This also stops a post that
 * would break the next build.
 */
function checkMdx() {
  return (tree: unknown) => {
    const reject = (node: any, why: string): never => {
      const line = node.position?.start?.line;
      throw new ValidationError(`Body${line ? ` line ${line}` : ''}: ${why}`);
    };
    const walk = (node: any) => {
      if (node.type === 'mdxjsEsm') reject(node, 'import and export are not allowed.');
      if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
        // Comments are harmless; anything else is JavaScript.
        if (String(node.value).replace(/\/\*[\s\S]*?\*\//g, '').trim()) {
          reject(node, '{ } expressions are not allowed. Write a literal brace as \\{ or put code in a ``` block.');
        }
      }
      if (['link', 'image', 'definition'].includes(node.type) && !safeUrl(node.url)) {
        reject(node, `this link type is not allowed: ${node.url.slice(0, 40)}`);
      }
      if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        const name: string | null = node.name;
        const component = name === 'Callout' || name === 'CodeBlock';
        if (name !== null && !component && !TAGS.has(name)) {
          reject(node, `<${name}> is not available. Use <Callout>, <CodeBlock>, plain HTML tags, or put it in a \`\`\` block.`);
        }
        const attributes = new Map<string, unknown>();
        for (const attribute of node.attributes) {
          if (attribute.type !== 'mdxJsxAttribute' || (attribute.value !== null && typeof attribute.value !== 'string')) {
            reject(node, 'attributes must be plain text, like language="go".');
          }
          const allowed = component
            ? attribute.name === (name === 'Callout' ? 'type' : 'language')
            : HTML_ATTRIBUTES.has(attribute.name);
          if (!allowed) reject(node, `the "${attribute.name}" attribute is not allowed on <${name}>.`);
          if ((attribute.name === 'href' || attribute.name === 'src') && !safeUrl(attribute.value ?? '')) {
            reject(node, 'this link type is not allowed.');
          }
          attributes.set(attribute.name, attribute.value);
        }
        if (name === 'CodeBlock' && !attributes.get('language')) reject(node, '<CodeBlock> needs language="…".');
        if (name && VOID_TAGS.has(name) && node.children.length) reject(node, `<${name}> cannot have content.`);
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

/** Compiles (never runs) the post with the same plugins the blog page uses, after the safety check. */
export async function compileBlogBody(body: string) {
  const { remarkPlugins, rehypePlugins } = blogMdxOptions;
  try {
    return await serialize(body, { mdxOptions: { remarkPlugins: [checkMdx, ...remarkPlugins], rehypePlugins } });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const ours = message.match(/Body(?: line \d+)?: [^\n]+/);
    throw new ValidationError(ours ? ours[0] : `Body: this MDX does not compile. ${message.slice(0, 600)}`);
  }
}

export async function validateBlog(value: unknown): Promise<BlogDraft> {
  const post = validate(blogSchema, value) as BlogDraft;
  if ([post.title, post.description, post.author, ...post.tags].some((v) => v.includes('<'))) {
    throw new ValidationError('Title, description, author and tags cannot contain "<".');
  }
  if (new Set(post.tags).size !== post.tags.length) throw new ValidationError('Tags must be unique.');
  await compileBlogBody(post.body);
  return post;
}

/** Frontmatter is always generated here. JSON strings are valid YAML. */
export function serializeBlog(post: BlogDraft): string {
  const keys = ['title', 'description', 'image', 'date', 'tags', 'isPublished', 'author'] as const;
  const head = keys
    .filter((key) => post[key] !== undefined)
    .map((key) => `${key}: ${JSON.stringify(post[key])}`)
    .join('\n');
  return `---\n${head}\n---\n\n${post.body}\n`;
}

export function parseBlog(source: string): BlogDraft {
  // gray-matter runs JavaScript for "---js" front matter; accept plain YAML only.
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.startsWith('---\n')) throw new ValidationError('This post has no YAML front matter.');
  const { data, content } = matter(text);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? '');
  return {
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    image: data.image ? String(data.image) : '',
    date,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    author: String(data.author ?? ''),
    isPublished: Boolean(data.isPublished),
    body: content.trim(),
  };
}
