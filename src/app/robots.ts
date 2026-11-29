import type { MetadataRoute } from 'next';

const robots = (): MetadataRoute.Robots => ({
  rules: [
    {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/panel', '/login', '/api/', '/*.json$', '/src/'],
      crawlDelay: 1,
    },
  ],
  sitemap: 'https://giasuhoangha.com/sitemap.xml',
  host: 'https://giasuhoangha.com',
});

export default robots;
