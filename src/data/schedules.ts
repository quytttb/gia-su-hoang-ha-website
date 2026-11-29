'use server';

import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { Schedule } from '@/types';
import { AuthorizationError, getVerifiedAuthUser, requirePanelUser } from '@/lib/auth/server';
import { phoneSchema } from '@/lib/validations/common';
import type { ActionResult } from '@/actions/types';

const publicFields = {
  id: true,
  classId: true,
  className: true,
  startDate: true,
  startTime: true,
  endTime: true,
  tutorId: true,
  tutorName: true,
  maxStudents: true,
  status: true,
} satisfies Prisma.ScheduleSelect;

type ScheduleRecord = Prisma.ScheduleGetPayload<{ select: typeof publicFields }> & {
  studentPhones?: string[];
};

function toSchedule(record: ScheduleRecord): Schedule {
  return {
    id: record.id,
    classId: record.classId,
    className: record.className,
    startDate: record.startDate.toISOString().split('T')[0],
    startTime: record.startTime,
    endTime: record.endTime,
    tutorId: record.tutorId,
    tutorName: record.tutorName,
    maxStudents: record.maxStudents,
    studentPhones: record.studentPhones ?? [],
    status: record.status,
  };
}

function sortSchedules(schedules: Schedule[]): Schedule[] {
  return schedules.sort((a, b) => {
    if (a.startDate !== b.startDate) {
      return a.startDate.localeCompare(b.startDate);
    }
    return a.startTime.localeCompare(b.startTime);
  });
}

export async function getAllSchedules(): Promise<Schedule[]> {
  await requirePanelUser();
  try {
    const records = await prisma.schedule.findMany();
    return sortSchedules(records.map(toSchedule));
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return [];
  }
}

export async function getSchedulesByClassId(classId: string): Promise<Schedule[]> {
  if (typeof classId !== 'string' || !classId) return [];
  const records = await prisma.schedule.findMany({
    where: { classId, class: { isActive: true } },
    select: publicFields,
  });
  return sortSchedules(records.map(toSchedule));
}

export async function getSchedulesByDate(date: string): Promise<Schedule[]> {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const start = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== date) return [];
  const nextDay = new Date(start.getTime() + 86_400_000);
  const records = await prisma.schedule.findMany({
    where: { startDate: { gte: start, lt: nextDay }, class: { isActive: true } },
    select: publicFields,
  });
  return sortSchedules(records.map(toSchedule));
}

const verifiedPhoneMessage =
  'Cần tài khoản có số điện thoại đã xác minh. Vui lòng liên hệ trung tâm để xem lịch riêng.';

export async function getMySchedules(): Promise<ActionResult<Schedule[]>> {
  try {
    const authUser = await getVerifiedAuthUser();
    if (!authUser?.phone || !authUser.phone_confirmed_at) {
      return { success: false, error: verifiedPhoneMessage };
    }
    const profile = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { isActive: true },
    });
    if (!profile?.isActive) return { success: false, error: verifiedPhoneMessage };

    // Supabase may provide an E.164 number without its leading plus. Legacy
    // schedule rows also contain local-format numbers.
    const phone = authUser.phone.startsWith('84') ? `+${authUser.phone}` : authUser.phone;
    const normalized = phoneSchema.safeParse(phone);
    if (!normalized.success) return { success: false, error: verifiedPhoneMessage };
    const national = normalized.data;
    const e164 = `84${national.slice(1)}`;
    const records = await prisma.schedule.findMany({
      where: { studentPhones: { hasSome: [national, e164, `+${e164}`] } },
      select: publicFields,
    });
    return { success: true, data: sortSchedules(records.map(toSchedule)) };
  } catch (error) {
    if (error instanceof AuthorizationError && error.code === 'UNAUTHENTICATED') {
      return { success: false, error: verifiedPhoneMessage };
    }
    console.error('Không thể đọc lịch cá nhân:', error instanceof Error ? error.name : 'Error');
    return { success: false, error: 'Không thể tải lịch cá nhân lúc này. Vui lòng thử lại sau.' };
  }
}

export async function getAvailableScheduleDates(): Promise<string[]> {
  const records = await prisma.schedule.findMany({
    where: { class: { isActive: true } },
    select: { startDate: true },
  });
  const dates = records.map(r => r.startDate.toISOString().split('T')[0]);
  return Array.from(new Set(dates)).sort();
}
