'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requirePanelUser } from '@/lib/auth/server';
import {
  assertLeadRateLimit,
  getRequestIpHash,
  leadWindows,
  withLeadTransaction,
} from '@/lib/lead-intake';
import {
  registrationRequestSchema,
  type CreateRegistrationInput,
} from '@/lib/validations/registration-request';
import type { ActionResult } from './types';

type RegistrationReceipt = {
  isNew: boolean;
  className?: string;
  classSchedule?: string;
};

export async function createRegistration(
  input: CreateRegistrationInput
): Promise<ActionResult<RegistrationReceipt>> {
  const parsed = registrationRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Thông tin đăng ký không hợp lệ',
    };
  }
  const request = parsed.data;

  try {
    const ipHash = await getRequestIpHash();

    return await withLeadTransaction(async tx => {
      const course =
        request.type === 'class'
          ? await tx.class.findFirst({
              where: { id: request.classId, isActive: true },
              select: { id: true, name: true, schedule: true, price: true },
            })
          : null;
      if (request.type === 'class' && !course) {
        return { success: false, error: 'Không tìm thấy lớp học đang hoạt động' };
      }

      const lead = {
        type: request.type,
        classId: course?.id ?? null,
        studentName: request.name,
        studentPhone: request.parentPhone,
        studentSchool: request.school,
        parentName: request.parentName,
        parentPhone: request.parentPhone,
        parentAddress: request.parentAddress,
        notes: request.academicDescription || null,
        tutorCriteria: request.type === 'class' ? null : request.tutorCriteria,
      };
      const { duplicateSince, limitSince, maxPerPhone, maxPerIp, maxGlobal } = leadWindows();
      const publicCourse = { className: course?.name, classSchedule: course?.schedule };
      const duplicate = await tx.registration.findFirst({
        where: { ...lead, createdAt: { gte: duplicateSince } },
        select: { id: true },
      });
      if (duplicate) return { success: true, data: { isNew: false, ...publicCourse } };

      const limitError = await assertLeadRateLimit(tx, {
        phone: request.parentPhone,
        ipHash,
        limitSince,
        maxPerPhone,
        maxPerIp,
        maxGlobal,
      });
      if (limitError) return { success: false, error: limitError };

      await tx.registration.create({
        data: {
          ...lead,
          id: randomUUID(),
          status: 'pending',
          registrationDate: new Date(),
          ipHash,
          ...(course && {
            className: course.name,
            classSchedule: course.schedule,
            preferredSchedule: course.schedule,
            paymentStatus: 'pending',
            totalAmount: course.price,
            paidAmount: 0,
          }),
          ...(request.type !== 'class' && {
            tutorType: request.type === 'tutor_teacher' ? 'teacher' : 'student',
          }),
        },
        select: { id: true },
      });
      return { success: true, data: { isNew: true, ...publicCourse } };
    });
  } catch (error) {
    console.error('Không thể lưu đăng ký:', error instanceof Error ? error.name : 'UnknownError');
    return {
      success: false,
      error: 'Không thể lưu đăng ký. Vui lòng thử lại sau.',
    };
  }
}

export async function approveRegistration(registrationId: string): Promise<ActionResult> {
  const actor = await requirePanelUser();
  try {
    const { count } = await prisma.registration.updateMany({
      where: { id: registrationId, status: 'pending' },
      data: {
        status: 'approved',
        approvedById: actor.id,
        approvedByName: actor.name,
        approvedAt: new Date(),
      },
    });

    if (!count) return { success: false, error: 'Đăng ký này không còn chờ duyệt' };
    revalidatePath('/panel/registrations');
    return { success: true };
  } catch (error) {
    console.error('approveRegistration:', error instanceof Error ? error.name : 'Error');
    return {
      success: false,
      error: 'Không thể duyệt đăng ký',
    };
  }
}

export async function rejectRegistration(
  registrationId: string,
  rejectionReason: string
): Promise<ActionResult> {
  const actor = await requirePanelUser();
  const reason = typeof rejectionReason === 'string' ? rejectionReason.trim() : '';
  if (!reason || reason.length > 1000) {
    return { success: false, error: 'Vui lòng nhập lý do từ chối (tối đa 1000 ký tự)' };
  }
  try {
    const { count } = await prisma.registration.updateMany({
      where: { id: registrationId, status: 'pending' },
      data: {
        status: 'rejected',
        rejectionReason: reason,
        approvedById: actor.id,
        approvedByName: actor.name,
      },
    });

    if (!count) return { success: false, error: 'Đăng ký này không còn chờ duyệt' };
    revalidatePath('/panel/registrations');
    return { success: true };
  } catch (error) {
    console.error('rejectRegistration:', error instanceof Error ? error.name : 'Error');
    return {
      success: false,
      error: 'Không thể từ chối đăng ký',
    };
  }
}
