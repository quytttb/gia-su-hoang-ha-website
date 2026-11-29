import { create } from 'zustand';
import {
  getNewContactCount,
  getRecentNewContacts,
  type ContactMessage,
} from '@/actions/contact-admin';

export interface RecentMessage {
  id: string;
  name: string;
  message: string;
  createdAt?: string | Date;
}

interface NotificationStore {
  newMessagesCount: number;
  recentMessages: RecentMessage[];
  refreshNotifications: () => Promise<void>;
}

const toRecentMessage = (msg: ContactMessage): RecentMessage => ({
  id: msg.id,
  name: msg.name,
  message: msg.message,
  createdAt: msg.createdAt,
});

let notificationInterval: ReturnType<typeof setInterval> | null = null;
let pollingGeneration = 0;

export const useNotificationStore = create<NotificationStore>(set => ({
  newMessagesCount: 0,
  recentMessages: [],
  refreshNotifications: async () => {
    if (!notificationInterval) return;
    const generation = pollingGeneration;
    try {
      const [newMessagesCount, recent] = await Promise.all([
        getNewContactCount(),
        getRecentNewContacts(5),
      ]);
      if (generation !== pollingGeneration) return;
      set({
        newMessagesCount,
        recentMessages: recent.map(toRecentMessage),
      });
    } catch {
      if (generation === pollingGeneration) console.warn('Không thể tải thông báo panel');
    }
  },
}));

export const startNotificationPolling = () => {
  if (notificationInterval) return;
  const { refreshNotifications } = useNotificationStore.getState();
  notificationInterval = setInterval(refreshNotifications, 30_000);
  void refreshNotifications();
};

export const stopNotificationPolling = () => {
  if (notificationInterval) {
    clearInterval(notificationInterval);
    notificationInterval = null;
  }
  pollingGeneration += 1;
  useNotificationStore.setState({ newMessagesCount: 0, recentMessages: [] });
};
