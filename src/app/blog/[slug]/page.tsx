import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import BlogDetailScreen from '@/components/screens/BlogDetailScreen';
import { hasSupabaseConfig } from '@/lib/env';
import { getPostBySlug, getRelatedPosts } from '@/data/blog';
import { buildMetadata } from '@/lib/metadata';

interface BlogDetailRouteProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = 'force-dynamic';

const getPublicPost = cache(getPostBySlug);

export const generateMetadata = async ({ params }: BlogDetailRouteProps): Promise<Metadata> => {
  const { slug } = await params;

  if (!hasSupabaseConfig) {
    return buildMetadata({
      title: 'Bài viết giáo dục - Trung tâm Gia Sư Hoàng Hà',
      description: 'Nội dung blog giáo dục và kinh nghiệm học tập từ Trung tâm Gia Sư Hoàng Hà.',
      canonical: `https://giasuhoangha.com/blog/${slug}`,
    });
  }

  try {
    const post = await getPublicPost(slug);
    if (post) {
      return buildMetadata({
        title: post.seo?.metaTitle || `${post.title} - Blog Giáo Dục`,
        description: post.seo?.metaDescription || post.excerpt,
        keywords: post.seo?.keywords?.join(', ') || post.tags?.join(', '),
        canonical: `https://giasuhoangha.com/blog/${slug}`,
        ogImage: post.imageUrl || '/og-image.jpg',
      });
    }
  } catch (error) {
    console.error('Failed to generate blog metadata:', error);
  }

  return buildMetadata({
    title: 'Bài viết giáo dục - Trung tâm Gia Sư Hoàng Hà',
    description: 'Nội dung blog giáo dục và kinh nghiệm học tập từ Trung tâm Gia Sư Hoàng Hà.',
    canonical: `https://giasuhoangha.com/blog/${slug}`,
  });
};

const BlogDetailRoute = async ({ params }: BlogDetailRouteProps) => {
  const { slug } = await params;
  const post = await getPublicPost(slug);
  if (!post) notFound();
  const { relatedPosts, latestPosts } = await getRelatedPosts(
    post.id,
    post.category?.id,
    post.tags
  );

  return (
    <BlogDetailScreen
      slug={slug}
      post={post}
      relatedPosts={relatedPosts}
      latestPosts={latestPosts}
    />
  );
};

export default BlogDetailRoute;
