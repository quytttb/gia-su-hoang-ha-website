'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { startNotificationPolling, stopNotificationPolling } from '@/stores/useNotificationStore';

const NotificationInitializer = () => {
  const { user } = useAuth();
  const panelUserId =
    user?.isActive && (user.role === 'admin' || user.role === 'staff') ? user.uid : null;

  useEffect(() => {
    if (!panelUserId) return;
    startNotificationPolling();
    return stopNotificationPolling;
  }, [panelUserId]);

  return null;
};

export default NotificationInitializer;
