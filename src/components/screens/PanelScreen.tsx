import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const PanelScreen = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-6">
          <h2 className="text-2xl font-bold text-foreground mb-2">Chào mừng trở lại!</h2>
          <p className="text-muted-foreground">
            Chọn một tác vụ bên dưới để quản lý hoạt động của trung tâm.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Thao tác nhanh</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-auto flex-col p-4" asChild>
              <Link href="/panel/classes">
                <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-primary text-xl">📚</span>
                </div>
                <span className="text-sm font-medium">Thêm lớp học</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col p-4" asChild>
              <Link href="/panel/schedules">
                <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-primary text-xl">📅</span>
                </div>
                <span className="text-sm font-medium">Lập lịch</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col p-4" asChild>
              <Link href="/panel/registrations">
                <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-primary text-xl">👥</span>
                </div>
                <span className="text-sm font-medium">Xem đăng ký</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col p-4" asChild>
              <Link href="/panel/analytics">
                <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-primary text-xl">📊</span>
                </div>
                <span className="text-sm font-medium">Xem báo cáo</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PanelScreen;
