import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getNewContactCount, getRecentNewContacts, useAuth } = vi.hoisted(() => ({
  getNewContactCount: vi.fn(),
  getRecentNewContacts: vi.fn(),
  useAuth: vi.fn(),
}));
vi.mock('@/actions/contact-admin', () => ({ getNewContactCount, getRecentNewContacts }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth }));

import NotificationInitializer from '@/components/providers/NotificationInitializer';
import { useNotificationStore } from '@/stores/useNotificationStore';

describe('panel notification lifecycle', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getNewContactCount.mockResolvedValue(1);
    getRecentNewContacts.mockResolvedValue([]);
  });

  afterEach(cleanup);

  it('starts notifications only for an active panel role and clears them on logout', async () => {
    useAuth.mockReturnValue({ user: { uid: 'guest', isActive: true, role: 'user' } });
    const view = render(<NotificationInitializer />);
    expect(getNewContactCount).not.toHaveBeenCalled();

    useAuth.mockReturnValue({ user: { uid: 'staff-fixture', isActive: true, role: 'staff' } });
    await act(async () => view.rerender(<NotificationInitializer />));
    expect(getNewContactCount).toHaveBeenCalledTimes(1);
    expect(useNotificationStore.getState().newMessagesCount).toBe(1);

    useAuth.mockReturnValue({ user: null });
    view.rerender(<NotificationInitializer />);
    expect(useNotificationStore.getState().newMessagesCount).toBe(0);
  });

  it('discards a pending response after the panel unmounts', async () => {
    useAuth.mockReturnValue({ user: { uid: 'staff-fixture', isActive: true, role: 'staff' } });
    let finish: () => void = () => {};
    getRecentNewContacts.mockImplementation(
      () =>
        new Promise(resolve => {
          finish = () => resolve([{ id: 'fixture', name: 'Người gửi', message: 'Tin nhắn' }]);
        })
    );

    const view = render(<NotificationInitializer />);
    expect(getRecentNewContacts).toHaveBeenCalledTimes(1);
    view.unmount();
    await act(async () => finish());

    expect(useNotificationStore.getState().recentMessages).toEqual([]);
    expect(useNotificationStore.getState().newMessagesCount).toBe(0);
  });
});
