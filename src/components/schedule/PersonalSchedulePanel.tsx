import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { formatDate } from '../../utils/helpers';
import SectionHeading from '../shared/SectionHeading';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { usePersonalSchedules } from '@/hooks/useSchedules';

const PersonalSchedulePanel = ({ canLookup }: { canLookup: boolean }) => {
  const { data, isPending, isError, mutate } = usePersonalSchedules();
  const schedules = canLookup && data?.success ? (data.data ?? []) : null;
  return (
    <div>
      <SectionHeading title="Lịch học cá nhân" variant="left" />
      <Card>
        <CardContent className="space-y-4 p-6">
          <p className="text-sm text-muted-foreground">
            Lịch riêng chỉ hiển thị với tài khoản có số điện thoại đã xác minh. Nếu chưa xác minh,
            vui lòng liên hệ trung tâm.
          </p>
          {canLookup && (
            <Button type="button" className="w-full" disabled={isPending} onClick={() => mutate()}>
              {isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Xem lịch của tôi
            </Button>
          )}
          {canLookup && (isError || data?.success === false) && (
            <Alert variant="destructive">
              <AlertDescription>
                {data?.error ?? 'Chưa tải được lịch học cá nhân.'}
              </AlertDescription>
            </Alert>
          )}
          {!!schedules?.length && (
            <ul className="divide-y divide-border" aria-label="Lịch học của bạn">
              {schedules.map(schedule => (
                <li key={schedule.id} className="py-3">
                  <p className="font-medium text-foreground">{schedule.className}</p>
                  <p className="text-sm text-muted-foreground">
                    Ngày: {formatDate(schedule.startDate)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Giờ: {schedule.startTime} - {schedule.endTime}
                  </p>
                  <p className="text-sm text-muted-foreground">Giáo viên: {schedule.tutorName}</p>
                </li>
              ))}
            </ul>
          )}
          {schedules?.length === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có lịch học cho tài khoản này.</p>
          )}
          <Button variant="outline" className="w-full" asChild>
            <Link href="/contact">Liên hệ trung tâm</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default PersonalSchedulePanel;
