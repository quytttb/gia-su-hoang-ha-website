'use server';

import { randomUUID } from 'crypto';
import { headers } from 'next/headers';
import {
  assertLeadRateLimit,
  getRequestIpHash,
  leadWindows,
  withLeadTransaction,
} from '@/lib/lead-intake';
import { contactSchema, type ContactFormValues } from '@/lib/validations/contact';
import type { ActionResult } from './types';

export async function saveContactMessage(
  input: ContactFormValues
): Promise<ActionResult<{ isNew: boolean }>> {
  const result = contactSchema.safeParse(input);
  if (!result.success) {
    return {
      success: false,
      error: result.error.issues[0]?.message ?? 'Thông tin liên hệ không hợp lệ',
    };
  }

  const { name, email, phone, message } = result.data;
  try {
    const headersList = await headers();
    const userAgent = headersList.get('user-agent')?.slice(0, 512);
    const ipHash = await getRequestIpHash(headersList);

    return await withLeadTransaction(async tx => {
      const { duplicateSince, limitSince, maxPerPhone, maxPerIp, maxGlobal } = leadWindows();
      const duplicate = await tx.contact.findFirst({
        where: { name, email, phone, message, createdAt: { gte: duplicateSince } },
        select: { id: true },
      });
      if (duplicate) return { success: true, data: { isNew: false } };

      const limitError = await assertLeadRateLimit(tx, {
        phone,
        ipHash,
        limitSince,
        maxPerPhone,
        maxPerIp,
        maxGlobal,
      });
      if (limitError) return { success: false, error: limitError };

      await tx.contact.create({
        data: { id: randomUUID(), name, email, phone, message, status: 'new', userAgent, ipHash },
        select: { id: true },
      });
      return { success: true, data: { isNew: true } };
    });
  } catch (error) {
    console.error('Không thể lưu tin nhắn:', error instanceof Error ? error.name : 'UnknownError');
    return {
      success: false,
      error: 'Không thể lưu tin nhắn vào cơ sở dữ liệu',
    };
  }
}
