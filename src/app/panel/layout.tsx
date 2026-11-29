import PanelLayout from '@/components/panel/layout/PanelLayout';
import { AuthorizationError, requirePanelUser } from '@/lib/auth/server';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface PanelRouteLayoutProps {
  children: React.ReactNode;
}

const PanelRouteLayout = async ({ children }: PanelRouteLayoutProps) => {
  try {
    await requirePanelUser();
  } catch (error) {
    if (error instanceof AuthorizationError && error.code === 'UNAUTHENTICATED') {
      redirect('/login?from=/panel');
    }
    if (error instanceof AuthorizationError && error.code === 'AUTH_UNAVAILABLE') {
      throw error;
    }
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-center">
        <div>
          <h1 className="text-xl font-semibold">Không có quyền truy cập</h1>
          <p className="mt-2 text-muted-foreground">
            Tài khoản này không thuộc nhân viên đang hoạt động. Vui lòng liên hệ quản trị viên.
          </p>
        </div>
      </main>
    );
  }
  return <PanelLayout>{children}</PanelLayout>;
};

export default PanelRouteLayout;
