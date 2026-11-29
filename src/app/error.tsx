'use client';

import ErrorDisplay from '@/components/shared/ErrorDisplay';

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <ErrorDisplay
      fullPage
      message="Tạm thời không tải được trang"
      details="Vui lòng thử lại sau. Nếu lỗi vẫn tiếp diễn, hãy liên hệ trung tâm."
      onRetry={reset}
    />
  );
}
