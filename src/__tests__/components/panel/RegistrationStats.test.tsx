import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import RegistrationStats from '@/components/panel/registrations/RegistrationStats';

describe('RegistrationStats', () => {
  it('shows a useful error instead of fabricated zero totals', () => {
    render(<RegistrationStats error />);

    expect(screen.getByText(/Không thể tải thống kê đăng ký/)).toBeInTheDocument();
    expect(screen.queryByText('Tổng đăng ký')).not.toBeInTheDocument();
  });
});
