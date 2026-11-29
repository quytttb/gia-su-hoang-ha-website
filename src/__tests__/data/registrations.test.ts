import { beforeEach, describe, expect, it, vi } from 'vitest';

const { count, findMany, groupBy, requirePanelUser } = vi.hoisted(() => ({
  count: vi.fn(),
  findMany: vi.fn(),
  groupBy: vi.fn(),
  requirePanelUser: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    registration: { count, findMany, findUnique: vi.fn(), groupBy },
  },
}));
vi.mock('@/lib/auth/server', () => ({ requirePanelUser }));

import { getRegistrations, getRegistrationStats } from '@/data/registrations';

describe('registration panel data boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePanelUser.mockResolvedValue({ id: 'panel-user' });
    count.mockResolvedValue(0);
    findMany.mockResolvedValue([]);
    groupBy.mockResolvedValue([]);
  });

  it('requires a verified panel user before reading registration data', async () => {
    requirePanelUser.mockRejectedValue(new Error('FORBIDDEN'));

    await expect(getRegistrations()).rejects.toThrow('FORBIDDEN');
    expect(count).not.toHaveBeenCalled();
    expect(findMany).not.toHaveBeenCalled();
  });

  it('filters at the database, clamps the page, and always takes ten rows', async () => {
    count.mockResolvedValue(14);

    const result = await getRegistrations({
      page: 99,
      kind: 'tutor',
      status: 'pending',
      search: ' 090 ',
    });

    const where = {
      status: 'pending',
      type: { in: ['tutor_teacher', 'tutor_student'] },
      OR: [
        { studentName: { contains: '090', mode: 'insensitive' } },
        { parentName: { contains: '090', mode: 'insensitive' } },
        { studentPhone: { contains: '090' } },
        { parentPhone: { contains: '090' } },
      ],
    };
    expect(count).toHaveBeenCalledWith({ where });
    expect(findMany).toHaveBeenCalledWith({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: 10,
      take: 10,
    });
    expect(result).toMatchObject({ page: 2, pageSize: 10, total: 14, totalPages: 2 });
  });

  it('rejects an invalid status before querying the database', async () => {
    await expect(getRegistrations({ status: 'not-a-status' as 'pending' })).rejects.toThrow(
      'Trạng thái đăng ký không hợp lệ'
    );
    expect(count).not.toHaveBeenCalled();
  });

  it('returns aggregate counts without loading registration PII rows', async () => {
    groupBy.mockResolvedValue([
      { status: 'pending', _count: { _all: 3 } },
      { status: 'approved', _count: { _all: 4 } },
      { status: 'rejected', _count: { _all: 2 } },
    ]);
    count.mockResolvedValue(5);

    await expect(getRegistrationStats({ kind: 'class' })).resolves.toEqual({
      totalRegistrations: 9,
      pendingRegistrations: 3,
      approvedRegistrations: 4,
      rejectedRegistrations: 2,
      recentRegistrations: 5,
    });
    expect(groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ by: ['status'], where: { type: 'class' } })
    );
    expect(findMany).not.toHaveBeenCalled();
  });

  it('does not fabricate empty totals when an aggregate query fails', async () => {
    groupBy.mockRejectedValue(new Error('database unavailable'));

    await expect(getRegistrationStats()).rejects.toThrow('database unavailable');
  });
});
