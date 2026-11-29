import { beforeEach, describe, expect, it, vi } from 'vitest';

const { findMany, findFirst, requirePanelUser } = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  requirePanelUser: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: { blogPost: { findMany, findFirst, findUnique: vi.fn() } },
}));
vi.mock('@/lib/auth/server', () => ({ requirePanelUser }));

import { getPostBySlug, listAdminPosts, listPosts } from '@/data/blog';

describe('blog data boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findMany.mockResolvedValue([]);
    requirePanelUser.mockResolvedValue({ id: 'panel-user' });
  });

  it('always scopes public lists to published posts and bounds the page size', async () => {
    await listPosts({ pageSize: 999, status: 'published' });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'published' }),
        take: 201,
      })
    );
  });

  it('queries public details with publication status in the database predicate', async () => {
    findFirst.mockResolvedValue(null);

    await expect(getPostBySlug('bai-viet')).resolves.toBeNull();
    expect(findFirst).toHaveBeenCalledWith({
      where: { slug: 'bai-viet', status: 'published' },
    });
  });

  it('does not turn a real public database failure into a fabricated empty state', async () => {
    findMany.mockRejectedValue(new Error('database unavailable'));
    await expect(listPosts()).rejects.toThrow('database unavailable');
  });

  it('guards admin reads and performs search at the data source across all statuses', async () => {
    await listAdminPosts({ status: 'all', search: ' Toán ', pageSize: 10 });

    expect(requirePanelUser).toHaveBeenCalledOnce();
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [{ title: { contains: 'Toán', mode: 'insensitive' } }, { tags: { has: 'toán' } }],
        },
      })
    );
  });
});
