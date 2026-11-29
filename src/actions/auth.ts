'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import type { User, UserRole } from '@/types/auth';
import { ROLE_PERMISSIONS } from '@/types/auth';
import { AuthorizationError, getVerifiedAuthUser } from '@/lib/auth/server';
import { nameSchema, phoneSchema } from '@/lib/validations/common';

const profileUpdatesSchema = z.object({
  name: nameSchema.optional(),
  phone: phoneSchema.optional(),
  avatar: z
    .string()
    .trim()
    .max(500)
    .pipe(z.url({ protocol: /^https$/ }))
    .optional(),
});

function mapDbUser(record: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string | null;
  avatar: string | null;
  createdAt: Date;
  lastLogin: Date | null;
  isActive: boolean;
}): User {
  return {
    uid: record.id,
    email: record.email,
    name: record.name,
    role: record.role,
    phone: record.phone ?? undefined,
    avatar: record.avatar ?? undefined,
    createdAt: record.createdAt,
    lastLogin: record.lastLogin ?? new Date(),
    isActive: record.isActive,
    permissions: ROLE_PERMISSIONS[record.role] || [],
  };
}

export async function getUserProfile(): Promise<User | null> {
  try {
    const authUser = await getVerifiedAuthUser();
    if (!authUser) return null;
    const profile = await prisma.user.findUnique({ where: { id: authUser.id } });
    if (!profile) return null;
    return mapDbUser(profile);
  } catch (error) {
    if (error instanceof AuthorizationError) return null;
    console.error('Error fetching user profile');
    return null;
  }
}

export async function syncUserOnLogin(): Promise<User | null> {
  try {
    const authUser = await getVerifiedAuthUser();
    if (!authUser?.email) return null;
    const preferredName = nameSchema.safeParse(authUser.user_metadata?.name);
    const emailName = nameSchema.safeParse(authUser.email.split('@')[0]);
    const name = preferredName.data ?? emailName.data ?? 'Người dùng';
    const profile = await prisma.user.upsert({
      where: { id: authUser.id },
      create: {
        id: authUser.id,
        email: authUser.email,
        name,
        role: 'user',
        lastLogin: new Date(),
      },
      update: { lastLogin: new Date() },
    });
    return mapDbUser(profile);
  } catch {
    console.error('Error syncing user on login');
    return null;
  }
}

export async function updateUserProfile(
  updates: Partial<Pick<User, 'name' | 'phone' | 'avatar'>>
): Promise<boolean> {
  const parsed = profileUpdatesSchema.safeParse(updates);
  if (!parsed.success) return false;
  try {
    const authUser = await getVerifiedAuthUser();
    if (!authUser) return false;
    await prisma.user.update({
      where: { id: authUser.id },
      data: parsed.data,
    });
    return true;
  } catch {
    console.error('Error updating user profile');
    return false;
  }
}
