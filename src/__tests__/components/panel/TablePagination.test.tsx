import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TablePagination from '@/components/panel/shared/TablePagination';

describe('TablePagination', () => {
  it('normalizes an empty result set to a stable disabled page', () => {
    const onPageChange = vi.fn();

    render(<TablePagination page={4} totalPages={0} onPageChange={onPageChange} />);

    expect(screen.getByText('Trang 1 / 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trước' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sau' })).toBeDisabled();
  });

  it('moves within the available page range', () => {
    const onPageChange = vi.fn();

    render(<TablePagination page={2} totalPages={3} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Trước' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sau' }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
  });
});
