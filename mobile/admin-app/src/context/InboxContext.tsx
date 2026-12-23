import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { ModuleId, usePermissions } from './PermissionContext';

export type InboxSection = 'appointments' | 'prayers' | 'diksha' | 'volunteers';

export const INBOX_SECTIONS: {
  id: InboxSection;
  module: ModuleId;
  path: string;
  /** True while somebody still has to act on it. */
  waiting: (item: any) => boolean;
}[] = [
  { id: 'appointments', module: 'schedule', path: '/scheduleRegistration', waiting: (item) => item.status === 'Pending' },
  { id: 'prayers', module: 'messages', path: '/connect', waiting: (item) => (item.status || 'new') === 'new' },
  { id: 'diksha', module: 'mantraDiksha', path: '/mantra-diksha', waiting: (item) => (item.status || 'pending') === 'pending' },
  { id: 'volunteers', module: 'volunteers', path: '/volunteer', waiting: (item) => !item.isApproved },
];

type Counts = Partial<Record<InboxSection, number>>;

const InboxContext = createContext<{ counts: Counts; total: number; sections: InboxSection[]; /** The last check did not get through for at least one part. */ failed: boolean; refresh: () => Promise<void> } | undefined>(undefined);

/** How many requests are waiting, shared by the tab badge, Home and Inbox so they always agree. */
export function InboxProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { canAccessModule, isLoading } = usePermissions();
  const [counts, setCounts] = useState<Counts>({});
  const [failed, setFailed] = useState(false);

  const sections = useMemo(
    () => (isAuthenticated && !isLoading ? INBOX_SECTIONS.filter((s) => canAccessModule(s.module)).map((s) => s.id) : []),
    [canAccessModule, isAuthenticated, isLoading],
  );

  const refresh = useCallback(async () => {
    const mine = INBOX_SECTIONS.filter((s) => sections.includes(s.id));
    const results = await Promise.allSettled(mine.map((s) => api.get(s.path)));
    setFailed(results.some((result) => result.status === 'rejected'));
    setCounts((now) => {
      const next: Counts = {};
      mine.forEach((s, i) => {
        const result = results[i];
        // A failed request keeps the last known number instead of claiming zero.
        if (result.status === 'rejected') next[s.id] = now[s.id];
        else next[s.id] = Array.isArray(result.value.data) ? result.value.data.filter((item: any) => item && !item.isDeleted && s.waiting(item)).length : 0;
      });
      return next;
    });
  }, [sections]);

  useEffect(() => {
    if (!sections.length) return;
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh, sections.length]);

  const total = Object.values(counts).reduce<number>((sum, n) => sum + (n || 0), 0);
  const value = useMemo(() => ({ counts, total, sections, failed, refresh }), [counts, failed, refresh, sections, total]);
  return <InboxContext.Provider value={value}>{children}</InboxContext.Provider>;
}

export function useInbox() {
  const context = useContext(InboxContext);
  if (!context) throw new Error('useInbox must be used within InboxProvider');
  return context;
}
