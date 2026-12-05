import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getNotifications } from '../api/alerts';
import { useAuth } from './AuthContext';

// Keeps the unread count for the Alerts tab badge (S2-09). It loads when the user logs in
// and whenever a screen asks for a refresh (the Alerts tab and the Home screen do on focus).
// There is no realtime: no live connection is used (Sprint 2 doc 8.1).
const AlertsContext = createContext({ unread: 0, refreshUnread: async () => {} });

export function AlertsProvider({ children }) {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!user) return;
    try {
      const result = await getNotifications({ unread: true });
      setUnread(result.unreadCount || 0);
    } catch {
      // The badge simply keeps its old number when the call fails.
    }
  }, [user]);

  useEffect(() => {
    if (user) refreshUnread();
    else setUnread(0);
  }, [user, refreshUnread]);

  const value = useMemo(() => ({ unread, setUnread, refreshUnread }), [unread, refreshUnread]);
  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}

export const useAlerts = () => useContext(AlertsContext);
