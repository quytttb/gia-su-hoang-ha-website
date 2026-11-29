import type { User as SupabaseUser } from '@supabase/supabase-js';
import { prisma } from '@/lib/prisma';
import { createClient } from '@/lib/supabase/server';
import type { UserRole } from '@/types/auth';

export type PanelUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
};

export class AuthorizationError extends Error {
  readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'AUTH_UNAVAILABLE';

  constructor(code: AuthorizationError['code']) {
    super(code === 'UNAUTHENTICATED' ? 'Authentication required' : 'Access denied');
    this.name = 'AuthorizationError';
    this.code = code;
  }
}

export async function getVerifiedAuthUser(): Promise<SupabaseUser | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error) throw new AuthorizationError('UNAUTHENTICATED');
    return data.user ?? null;
  } catch (error) {
    if (error instanceof AuthorizationError) throw error;
    throw new AuthorizationError('AUTH_UNAVAILABLE');
  }
}

export async function requirePanelUser(
  roles: readonly UserRole[] = ['admin', 'staff']
): Promise<PanelUser> {
  const authUser = await getVerifiedAuthUser();
  if (!authUser) throw new AuthorizationError('UNAUTHENTICATED');

  let user: PanelUser | null;
  try {
    user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
  } catch {
    throw new AuthorizationError('AUTH_UNAVAILABLE');
  }

  if (!user?.isActive || !roles.includes(user.role)) {
    throw new AuthorizationError('FORBIDDEN');
  }
  return user;
}
