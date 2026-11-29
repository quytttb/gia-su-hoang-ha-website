import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { headers } from 'next/headers';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

const DUPLICATE_WINDOW = 2 * 60_000;
const RATE_WINDOW = 15 * 60_000;
const MAX_PER_PHONE = 5;
const MAX_PER_IP = 8;
const MAX_GLOBAL = 80;
export const leadLimitMessage = 'Có quá nhiều yêu cầu. Vui lòng thử lại sau.';

export function leadWindows(now = Date.now()) {
  return {
    duplicateSince: new Date(now - DUPLICATE_WINDOW),
    limitSince: new Date(now - RATE_WINDOW),
    maxPerPhone: MAX_PER_PHONE,
    maxPerIp: MAX_PER_IP,
    maxGlobal: MAX_GLOBAL,
  };
}

type HeaderReader = { get(name: string): string | null };

export async function getRequestIpHash(headerList?: HeaderReader): Promise<string | null> {
  const secret = process.env.LEAD_RATE_LIMIT_SALT;
  // Only use the header set by Vercel. Without a trusted source and secret,
  // leave the IP unrecorded and rely on the phone and overall limits.
  if (process.env.VERCEL !== '1' || !secret || secret.length < 32) return null;
  const list = headerList ?? (await headers());
  const ip = list.get('x-vercel-forwarded-for')?.trim();
  if (!ip || !isIP(ip)) return null;
  return createHmac('sha256', secret).update(ip).digest('base64url');
}

// Persisted submissions are the shared state across instances. Serializable
// keeps duplicate/limit reads consistent with the write so parallel submits
// cannot all pass the check.
export async function withLeadTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(work, { isolationLevel: 'Serializable' });
    } catch (error) {
      const canRetry =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034';
      if (!canRetry || attempt >= 2) throw error;
    }
  }
}

export async function assertLeadRateLimit(
  tx: Prisma.TransactionClient,
  opts: {
    phone: string;
    ipHash: string | null;
    limitSince: Date;
    maxPerPhone: number;
    maxPerIp: number;
    maxGlobal: number;
  }
): Promise<string | null> {
  const [contactGlobal, registrationGlobal] = await Promise.all([
    tx.contact.count({ where: { createdAt: { gte: opts.limitSince } } }),
    tx.registration.count({ where: { createdAt: { gte: opts.limitSince } } }),
  ]);
  if (contactGlobal + registrationGlobal >= opts.maxGlobal) return leadLimitMessage;

  const [contactPhone, registrationPhone] = await Promise.all([
    tx.contact.count({ where: { phone: opts.phone, createdAt: { gte: opts.limitSince } } }),
    tx.registration.count({
      where: { parentPhone: opts.phone, createdAt: { gte: opts.limitSince } },
    }),
  ]);
  if (contactPhone + registrationPhone >= opts.maxPerPhone) return leadLimitMessage;

  if (opts.ipHash) {
    const [contactIp, registrationIp] = await Promise.all([
      tx.contact.count({ where: { ipHash: opts.ipHash, createdAt: { gte: opts.limitSince } } }),
      tx.registration.count({
        where: { ipHash: opts.ipHash, createdAt: { gte: opts.limitSince } },
      }),
    ]);
    if (contactIp + registrationIp >= opts.maxPerIp) return leadLimitMessage;
  }

  return null;
}
