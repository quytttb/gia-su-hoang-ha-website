import { beforeEach, describe, expect, it, vi } from 'vitest';

const { updateMany, deletePost, requirePanelUser } = vi.hoisted(() => ({
  updateMany: vi.fn(),
  deletePost: vi.fn(),
  requirePanelUser: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/prisma', () => ({
  prisma: {
    blogPost: {
      updateMany,
      delete: deletePost,
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));
vi.mock('@/lib/auth/server', () => ({ requirePanelUser }));

import { deletePost as deleteBlogPost, incrementViewCount } from '@/actions/blog';

describe('blog actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePanelUser.mockResolvedValue({ id: 'panel-user' });
  });

  it('guards destructive admin actions before accessing the post', async () => {
    requirePanelUser.mockRejectedValue(new Error('Access denied'));

    const result = await deleteBlogPost('draft-id');

    expect(result).toEqual({ success: false, error: 'Access denied' });
    expect(deletePost).not.toHaveBeenCalled();
  });

  it('increments only published rows and returns no post content', async () => {
    updateMany.mockResolvedValue({ count: 1 });

    await expect(incrementViewCount('published-id')).resolves.toEqual({
      success: true,
      data: { updated: true },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'published-id', status: 'published' },
      data: { viewCount: { increment: 1 } },
    });
  });

  it('reports a no-op for a non-published or missing row', async () => {
    updateMany.mockResolvedValue({ count: 0 });
    await expect(incrementViewCount('draft-id')).resolves.toEqual({
      success: true,
      data: { updated: false },
    });
  });
});
