import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getUser, findUnique } = vi.hoisted(() => ({
  getUser: vi.fn(),
  findUnique: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({ auth: { getUser } })),
}));
vi.mock('@/lib/prisma', () => ({
  prisma: { user: { findUnique } },
}));

import { AuthorizationError, getVerifiedAuthUser, requirePanelUser } from '@/lib/auth/server';

describe('panel authorization', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fails closed when Supabase cannot verify a session', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error('invalid') });
    await expect(getVerifiedAuthUser()).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('rejects an ordinary authenticated user', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'auth-user' } }, error: null });
    findUnique.mockResolvedValue({
      id: 'auth-user',
      email: 'user@example.com',
      name: 'User',
      role: 'user',
      isActive: true,
    });

    await expect(requirePanelUser()).rejects.toBeInstanceOf(AuthorizationError);
  });

  it('rejects inactive staff and honors admin-only routes', async () => {
    getUser.mockResolvedValue({ data: { user: { id: 'staff' } }, error: null });
    findUnique.mockResolvedValue({
      id: 'staff',
      email: 's@example.com',
      name: 'S',
      role: 'staff',
      isActive: false,
    });
    await expect(requirePanelUser()).rejects.toMatchObject({ code: 'FORBIDDEN' });

    findUnique.mockResolvedValue({
      id: 'staff',
      email: 's@example.com',
      name: 'S',
      role: 'staff',
      isActive: true,
    });
    await expect(requirePanelUser(['admin'])).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('returns only trusted database identity for active staff', async () => {
    getUser.mockResolvedValue({
      data: { user: { id: 'staff', email: 'untrusted@example.com' } },
      error: null,
    });
    const trusted = {
      id: 'staff',
      email: 'staff@example.com',
      name: 'Staff',
      role: 'staff',
      isActive: true,
    };
    findUnique.mockResolvedValue(trusted);
    await expect(requirePanelUser()).resolves.toEqual(trusted);
  });
});
