import StaffPage from '@/components/screens/panel/StaffScreen';
import { AuthorizationError, requirePanelUser } from '@/lib/auth/server';

const PanelStaffPage = async () => {
  try {
    await requirePanelUser(['admin']);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <p className="text-muted-foreground">Chỉ quản trị viên được quản lý nhân sự.</p>;
    }
    throw error;
  }
  return <StaffPage />;
};

export default PanelStaffPage;
