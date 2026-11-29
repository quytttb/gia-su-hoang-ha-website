import type { PropsWithChildren } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const { getMySchedules } = vi.hoisted(() => ({ getMySchedules: vi.fn() }));
vi.mock('@/data/schedules', () => ({ getMySchedules }));

import { usePersonalSchedules } from '@/hooks/useSchedules';

it('calls the personal schedules server action without React Query context', async () => {
  const resultData = { success: true, data: [] };
  getMySchedules.mockResolvedValue(resultData);
  const queryClient = new QueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  const { result } = renderHook(usePersonalSchedules, { wrapper });
  await act(async () => {
    await expect(result.current.mutateAsync()).resolves.toEqual(resultData);
  });

  expect(getMySchedules.mock.calls).toEqual([[]]);
});
