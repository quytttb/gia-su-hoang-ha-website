import SettingsPage from '@/components/screens/panel/SettingsScreen';
import { AuthorizationError, requirePanelUser } from '@/lib/auth/server';

const PanelSettingsPage = async () => {
  try {
    await requirePanelUser(['admin']);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return <p className="text-muted-foreground">Chỉ quản trị viên được thay đổi cài đặt.</p>;
    }
    throw error;
  }
  return <SettingsPage />;
};

export default PanelSettingsPage;
