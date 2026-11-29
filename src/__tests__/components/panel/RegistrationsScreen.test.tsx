import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { useQuery, queryKeys } = vi.hoisted(() => ({
  useQuery: vi.fn(),
  queryKeys: [] as unknown[][],
}));

vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { uid: 'staff-1' } }),
}));
vi.mock('@/data/registrations', () => ({
  getRegistrations: vi.fn(),
  getRegistrationStats: vi.fn(),
}));
vi.mock('@/data/classes', () => ({ getAdminClassById: vi.fn() }));
vi.mock('@/actions/registration', () => ({
  approveRegistration: vi.fn(),
  rejectRegistration: vi.fn(),
}));
vi.mock('@/components/panel/registrations/RegistrationStats', () => ({
  default: () => <div>stats</div>,
}));
vi.mock('@/components/panel/registrations/RegistrationTable', () => ({
  default: (props: {
    page: number;
    onPageChange: (page: number) => void;
    onFilterStatusChange: (status: string) => void;
  }) => (
    <div>
      <span>page:{props.page}</span>
      <button onClick={() => props.onPageChange(2)}>page two</button>
      <button onClick={() => props.onFilterStatusChange('pending')}>pending filter</button>
    </div>
  ),
}));

import RegistrationsScreen from '@/components/screens/panel/RegistrationsScreen';

describe('RegistrationsScreen pagination', () => {
  beforeEach(() => {
    queryKeys.length = 0;
    useQuery.mockImplementation((options: { queryKey: unknown[] }) => {
      queryKeys.push(options.queryKey);
      if (options.queryKey[0] === 'panel-registrations') {
        const requestedPage = (options.queryKey[2] as { page: number }).page;
        return {
          data: {
            registrations: [],
            page: requestedPage,
            pageSize: 10,
            total: 20,
            totalPages: 2,
          },
          isPending: false,
          isFetching: false,
          error: null,
          refetch: vi.fn(),
        };
      }
      return { data: undefined, isPending: false, isError: false, refetch: vi.fn() };
    });
  });

  it('resets to page one when the status filter changes', async () => {
    render(<RegistrationsScreen />);

    fireEvent.click(screen.getByRole('button', { name: 'page two' }));
    await waitFor(() => expect(screen.getByText('page:2')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'pending filter' }));

    await waitFor(() => {
      const listKeys = queryKeys.filter(key => key[0] === 'panel-registrations');
      expect(listKeys).toContainEqual([
        'panel-registrations',
        'staff-1',
        expect.objectContaining({ page: 1, status: 'pending' }),
      ]);
    });
  });
});
