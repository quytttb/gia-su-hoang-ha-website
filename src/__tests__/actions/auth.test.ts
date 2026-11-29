import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getVerifiedAuthUser, upsert, update } = vi.hoisted(() => ({
  getVerifiedAuthUser: vi.fn(),
  upsert: vi.fn(),
  update: vi.fn(),
}));
vi.mock('@/lib/auth/server', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/auth/server')>()),
  getVerifiedAuthUser,
}));
vi.mock('@/lib/prisma', () => ({ prisma: { user: { upsert, update } } }));

import { syncUserOnLogin, updateUserProfile } from '@/actions/auth';

describe('profile actions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getVerifiedAuthUser.mockResolvedValue({
      id: 'fixture-id',
      email: 'fixture@example.invalid',
      user_metadata: { name: '  Tên Kiểm Thử  ' },
    });
  });

  it('creates new profiles as ordinary users from the verified account', async () => {
    upsert.mockImplementation(async ({ create }) => ({ ...create, isActive: true }));
    await expect(syncUserOnLogin()).resolves.toMatchObject({
      uid: 'fixture-id',
      name: 'Tên Kiểm Thử',
      role: 'user',
    });
    expect(upsert).toHaveBeenCalledWith({
      where: { id: 'fixture-id' },
      create: expect.objectContaining({ email: 'fixture@example.invalid', role: 'user' }),
      update: { lastLogin: expect.any(Date) },
    });
  });

  it('normalizes valid self-profile updates', async () => {
    await expect(
      updateUserProfile({ name: '  Tên Mới  ', phone: '+84 912 345 678' })
    ).resolves.toBe(true);
    expect(update).toHaveBeenCalledWith({
      where: { id: 'fixture-id' },
      data: { name: 'Tên Mới', phone: '0912345678' },
    });
  });

  it('rejects non-HTTPS avatar URLs without updating the database', async () => {
    await expect(updateUserProfile({ avatar: 'http://example.invalid/avatar.png' })).resolves.toBe(
      false
    );
    expect(update).not.toHaveBeenCalled();
  });
});
