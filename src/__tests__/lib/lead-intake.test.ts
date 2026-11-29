import { Prisma } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock('@/lib/prisma', () => ({ prisma: { $transaction: transaction } }));

import {
  assertLeadRateLimit,
  getRequestIpHash,
  leadLimitMessage,
  leadWindows,
  withLeadTransaction,
} from '@/lib/lead-intake';

afterEach(() => {
  vi.unstubAllEnvs();
  transaction.mockReset();
});

describe('lead limits', () => {
  const options = {
    ...leadWindows(Date.UTC(2026, 10, 29)),
    phone: '0912345678',
    ipHash: 'fixture-hash',
  };

  it.each([
    { contact: [1, 1, 2], registration: [2, 1, 2], expected: null },
    { contact: [1, 3], registration: [2, 2], expected: leadLimitMessage },
    { contact: [1, 1, 4], registration: [2, 1, 4], expected: leadLimitMessage },
    { contact: [32], registration: [48], expected: leadLimitMessage },
  ])(
    'counts both forms toward each shared limit (%#)',
    async ({ contact, registration, expected }) => {
      const counts = (values: number[]) => vi.fn(async () => values.shift());
      const tx = {
        contact: { count: counts([...contact]) },
        registration: { count: counts([...registration]) },
      } as unknown as Prisma.TransactionClient;

      await expect(assertLeadRateLimit(tx, options)).resolves.toBe(expected);
    }
  );

  it('leaves IP unrecorded without a configured secret or Vercel context', async () => {
    const request = new Headers({ 'x-vercel-forwarded-for': '192.0.2.1' });
    vi.stubEnv('VERCEL', undefined);
    vi.stubEnv('LEAD_RATE_LIMIT_SALT', 'test-secret'.repeat(3));
    await expect(getRequestIpHash(request)).resolves.toBeNull();

    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('LEAD_RATE_LIMIT_SALT', undefined);
    await expect(getRequestIpHash(request)).resolves.toBeNull();
  });

  it('pseudonymizes a Vercel IP with a configured key', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('LEAD_RATE_LIMIT_SALT', 'test-secret'.repeat(3));
    const request = new Headers({ 'x-vercel-forwarded-for': '192.0.2.1' });
    const hash = await getRequestIpHash(request);
    expect(hash).toMatch(/^[\w-]{43}$/);
    await expect(getRequestIpHash(request)).resolves.toBe(hash);
    await expect(
      getRequestIpHash(new Headers({ 'x-forwarded-for': '192.0.2.1' }))
    ).resolves.toBeNull();
  });

  it('retries a serialization conflict using a fresh transaction', async () => {
    transaction
      .mockRejectedValueOnce(
        new Prisma.PrismaClientKnownRequestError('write conflict', {
          code: 'P2034',
          clientVersion: 'test',
        })
      )
      .mockResolvedValueOnce('stored');
    const work = vi.fn();
    await expect(withLeadTransaction(work)).resolves.toBe('stored');
    expect(transaction).toHaveBeenCalledTimes(2);
    expect(transaction).toHaveBeenLastCalledWith(work, { isolationLevel: 'Serializable' });
  });
});
