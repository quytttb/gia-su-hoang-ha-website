'use server';

import { prisma } from '@/lib/prisma';
import type { BlogCategory, BlogPost } from '@/types';
import { blogCategories } from '@/constants/blogData';
import { requirePanelUser } from '@/lib/auth/server';
import { sanitizeBlogHtml } from '@/lib/blog/sanitize';

type BlogPostRecord = Awaited<ReturnType<typeof prisma.blogPost.findMany>>[number];

export interface ListPostsOptions {
  pageSize?: number;
  categoryId?: string;
  tag?: string;
  /** @deprecated Public reads are always published. Kept for sitemap compatibility. */
  status?: 'published';
  sort?: 'latest' | 'popular';
  cursor?: string;
}

export interface ListAdminPostsOptions extends Omit<ListPostsOptions, 'status'> {
  status?: 'all' | 'draft' | 'published' | 'archived';
  search?: string;
}

export type AdminBlogPost = Omit<BlogPost, 'publishedAt'> & {
  publishedAt?: string;
  contentMarkdown: string;
};

const MIN_PAGE_SIZE = 1;
const MAX_PUBLIC_PAGE_SIZE = 200;
const MAX_ADMIN_PAGE_SIZE = 100;

function boundPageSize(value: number | undefined, maximum: number): number {
  if (!Number.isFinite(value)) return 10;
  return Math.min(maximum, Math.max(MIN_PAGE_SIZE, Math.trunc(value ?? 10)));
}

const DEFAULT_CATEGORY: BlogCategory = {
  id: 'uncategorized',
  name: 'Khác',
  slug: 'khac',
};

function resolveCategory(categoryId: string | null | undefined): BlogCategory {
  if (!categoryId) return DEFAULT_CATEGORY;
  return blogCategories.find(c => c.id === categoryId) ?? DEFAULT_CATEGORY;
}

function parseSeo(value: unknown): BlogPost['seo'] {
  if (!value || typeof value !== 'object') return undefined;
  const seo = value as Record<string, unknown>;
  return {
    metaTitle: typeof seo.metaTitle === 'string' ? seo.metaTitle : undefined,
    metaDescription: typeof seo.metaDescription === 'string' ? seo.metaDescription : undefined,
    keywords: Array.isArray(seo.keywords)
      ? seo.keywords.filter((k): k is string => typeof k === 'string')
      : undefined,
  };
}

function toBlogPost(record: BlogPostRecord): BlogPost {
  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    subtitle: record.subtitle ?? undefined,
    content: sanitizeBlogHtml(record.contentHtml),
    excerpt: record.excerpt,
    author: record.authorName,
    publishedAt: record.publishedAt?.toISOString() ?? record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    imageUrl: record.coverImageUrl ?? '',
    category: resolveCategory(record.categoryId),
    tags: record.tags,
    status: record.status,
    featured: record.featured,
    readTime: record.readTime,
    viewCount: record.viewCount,
    seo: parseSeo(record.seo),
  };
}

function toAdminBlogPost(record: BlogPostRecord): AdminBlogPost {
  return {
    ...toBlogPost(record),
    publishedAt: record.publishedAt?.toISOString(),
    contentMarkdown: record.contentMarkdown,
  };
}

export async function listPosts(
  options: ListPostsOptions = {}
): Promise<{ posts: BlogPost[]; cursor: string | null }> {
  const pageSize = boundPageSize(options.pageSize, MAX_PUBLIC_PAGE_SIZE);

  const records = await prisma.blogPost.findMany({
    where: {
      status: 'published',
      ...(options.categoryId ? { categoryId: options.categoryId } : {}),
      ...(options.tag ? { tags: { has: options.tag } } : {}),
    },
    orderBy:
      options.sort === 'popular'
        ? [{ viewCount: 'desc' }, { publishedAt: 'desc' }]
        : [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: pageSize + 1,
    ...(options.cursor
      ? {
          cursor: { id: options.cursor },
          skip: 1,
        }
      : {}),
  });

  const hasMore = records.length > pageSize;
  const page = hasMore ? records.slice(0, pageSize) : records;
  const cursor = hasMore ? (page[page.length - 1]?.id ?? null) : null;

  return { posts: page.map(toBlogPost), cursor };
}

export async function listAdminPosts(
  options: ListAdminPostsOptions = {}
): Promise<{ posts: AdminBlogPost[]; cursor: string | null }> {
  await requirePanelUser();
  const pageSize = boundPageSize(options.pageSize, MAX_ADMIN_PAGE_SIZE);
  const search = options.search?.trim();
  const records = await prisma.blogPost.findMany({
    where: {
      ...(options.status && options.status !== 'all' ? { status: options.status } : {}),
      ...(options.categoryId ? { categoryId: options.categoryId } : {}),
      ...(options.tag ? { tags: { has: options.tag } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { tags: { has: search.toLowerCase() } },
            ],
          }
        : {}),
    },
    orderBy:
      options.sort === 'popular'
        ? [{ viewCount: 'desc' }, { publishedAt: 'desc' }]
        : [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: pageSize + 1,
    ...(options.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
  });
  const hasMore = records.length > pageSize;
  const page = hasMore ? records.slice(0, pageSize) : records;
  return {
    posts: page.map(toAdminBlogPost),
    cursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const record = await prisma.blogPost.findFirst({ where: { slug, status: 'published' } });
  return record ? toBlogPost(record) : null;
}

export async function getAdminPostById(id: string): Promise<AdminBlogPost | null> {
  await requirePanelUser();
  const record = await prisma.blogPost.findUnique({ where: { id } });
  return record ? toAdminBlogPost(record) : null;
}

export async function getRelatedPosts(
  postId: string,
  categoryId?: string,
  tags?: string[]
): Promise<{ relatedPosts: BlogPost[]; latestPosts: BlogPost[] }> {
  const latest = await prisma.blogPost.findMany({
    where: { status: 'published', id: { not: postId } },
    orderBy: [{ publishedAt: 'desc' }],
    take: 6,
  });

  const relatedWhere = {
    status: 'published' as const,
    id: { not: postId },
    ...(categoryId ? { categoryId } : tags?.length ? { tags: { hasSome: tags } } : {}),
  };

  const related = await prisma.blogPost.findMany({
    where: relatedWhere,
    orderBy: [{ publishedAt: 'desc' }],
    take: 4,
  });

  return {
    relatedPosts: related.map(toBlogPost),
    latestPosts: latest.map(toBlogPost),
  };
}
