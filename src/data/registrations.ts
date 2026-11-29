'use server';

import { prisma } from '@/lib/prisma';
import type { Registration } from '@/types';
import { requirePanelUser } from '@/lib/auth/server';
import type { Prisma } from '@prisma/client';

type RegistrationRecord = Awaited<ReturnType<typeof prisma.registration.findMany>>[number];

const PAGE_SIZE = 10;
const REGISTRATION_STATUSES: Registration['status'][] = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'completed',
  'matched',
  'trial_scheduled',
];

export interface RegistrationListOptions {
  page?: number;
  status?: Registration['status'] | 'all';
  classId?: string;
  kind?: 'class' | 'tutor';
  search?: string;
}

export interface RegistrationPage {
  registrations: Registration[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface RegistrationStatsResult {
  totalRegistrations: number;
  pendingRegistrations: number;
  approvedRegistrations: number;
  rejectedRegistrations: number;
  recentRegistrations: number;
}

function toIsoString(value: Date | null | undefined): string | undefined {
  return value ? value.toISOString() : undefined;
}

function toTutorType(value: string | null | undefined): Registration['tutorType'] {
  if (value === 'teacher' || value === 'student') return value;
  return undefined;
}

function toRegistration(record: RegistrationRecord): Registration {
  return {
    id: record.id,
    userId: record.userId ?? undefined,
    type: record.type,
    classId: record.classId ?? undefined,
    className: record.className ?? undefined,
    tutorType: toTutorType(record.tutorType),
    tutorCriteria: record.tutorCriteria ?? undefined,
    studentName: record.studentName,
    studentPhone: record.studentPhone,
    studentSchool: record.studentSchool,
    parentName: record.parentName,
    parentPhone: record.parentPhone,
    parentAddress: record.parentAddress,
    preferredSchedule: record.preferredSchedule,
    notes: record.notes ?? undefined,
    registrationDate: record.registrationDate?.toISOString() ?? record.createdAt.toISOString(),
    status: record.status,
    approvedBy: record.approvedById ?? undefined,
    approvedByName: record.approvedByName ?? undefined,
    approvedAt: toIsoString(record.approvedAt),
    rejectionReason: record.rejectionReason ?? undefined,
    matchedTutorId: record.matchedTutorId ?? undefined,
    matchedTutorName: record.matchedTutorName ?? undefined,
    matchedAt: toIsoString(record.matchedAt),
    trialScheduledAt: toIsoString(record.trialScheduledAt),
    staffNotes: record.staffNotes ?? undefined,
  };
}

function normalizePage(page?: number): number {
  return Number.isInteger(page) && Number(page) > 0 ? Number(page) : 1;
}

function buildWhere(options: RegistrationListOptions): Prisma.RegistrationWhereInput {
  if (
    options.status &&
    options.status !== 'all' &&
    !REGISTRATION_STATUSES.includes(options.status)
  ) {
    throw new Error('Trạng thái đăng ký không hợp lệ');
  }

  const search = options.search?.trim().slice(0, 100);
  return {
    ...(options.status && options.status !== 'all' ? { status: options.status } : {}),
    ...(options.classId ? { classId: options.classId } : {}),
    ...(options.kind === 'class'
      ? { type: 'class' }
      : options.kind === 'tutor'
        ? { type: { in: ['tutor_teacher', 'tutor_student'] } }
        : {}),
    ...(search
      ? {
          OR: [
            { studentName: { contains: search, mode: 'insensitive' } },
            { parentName: { contains: search, mode: 'insensitive' } },
            { studentPhone: { contains: search } },
            { parentPhone: { contains: search } },
          ],
        }
      : {}),
  };
}

export async function getRegistrations(
  options: RegistrationListOptions = {}
): Promise<RegistrationPage> {
  await requirePanelUser();
  const where = buildWhere(options);
  const requestedPage = normalizePage(options.page);
  const total = await prisma.registration.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const records = await prisma.registration.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  return {
    registrations: records.map(toRegistration),
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages,
  };
}

export async function getRegistrationStats(
  options: Pick<RegistrationListOptions, 'classId' | 'kind'> = {}
): Promise<RegistrationStatsResult> {
  await requirePanelUser();
  const where = buildWhere(options);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [statusGroups, recentRegistrations] = await Promise.all([
    prisma.registration.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
    }),
    prisma.registration.count({
      where: {
        ...where,
        AND: [
          {
            OR: [
              { registrationDate: { gte: sevenDaysAgo } },
              { registrationDate: null, createdAt: { gte: sevenDaysAgo } },
            ],
          },
        ],
      },
    }),
  ]);
  const counts = new Map(statusGroups.map(group => [group.status, group._count._all]));

  return {
    totalRegistrations: statusGroups.reduce((sum, group) => sum + group._count._all, 0),
    pendingRegistrations: counts.get('pending') ?? 0,
    approvedRegistrations: counts.get('approved') ?? 0,
    rejectedRegistrations: counts.get('rejected') ?? 0,
    recentRegistrations,
  };
}

export async function getRegistrationById(id: string): Promise<Registration | null> {
  await requirePanelUser();
  try {
    const record = await prisma.registration.findUnique({ where: { id } });
    if (!record) return null;
    return toRegistration(record);
  } catch (error) {
    console.error('Error fetching registration by id:', error);
    return null;
  }
}
