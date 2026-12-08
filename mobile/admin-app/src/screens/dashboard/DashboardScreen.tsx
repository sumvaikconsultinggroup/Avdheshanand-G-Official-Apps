import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../context/PermissionContext';
import { useI18n } from '../../i18n/I18nProvider';
import {
  AdminHero,
  AdminMetricCard,
  AdminSectionHeader,
  AdminSurface,
} from '../../components/common';
import type { ModuleId } from '../../context/PermissionContext';
import { borderRadius, colors, spacing, typography, TAB_BAR_CLEARANCE } from '../../theme';
import { isAssignedToAdmin } from '../../utils/assignedToMe';

interface StatCard {
  title: string;
  value: number;
  icon: React.ComponentProps<typeof Icon>['name'];
  color: string;
  route: string;
  module: ModuleId;
  meta?: string;
}

interface DashboardSnapshot {
  prayerRequests: number;
  appointments: number;
  smartNotes: number;
  sevaTasks: number;
}

interface MyAssignment {
  id: string;
  title: string;
  detail: string;
  route: string;
}

interface FocusCard {
  label: string;
  count: number;
  icon: React.ComponentProps<typeof Icon>['name'];
  route: string;
  module: ModuleId;
  color: string;
  meta: string;
}

const DEFAULT_SNAPSHOT: DashboardSnapshot = {
  prayerRequests: 0,
  appointments: 0,
  smartNotes: 0,
  sevaTasks: 0,
};

export function DashboardScreen({ navigation }: any) {
  const { admin, logout } = useAuth();
  const { role, canAccessModule } = usePermissions();
  const { t } = useI18n();
  const homeTitle = t('admin.welcome', { name: admin?.username || admin?.name || t('common.admin') });
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<StatCard[]>([
    {
      title: t('admin.statUsers'),
      value: 0,
      icon: 'account-group-outline',
      color: colors.primary.saffron,
      route: 'UsersStack',
      module: 'users',
    },
    {
      title: t('admin.statEvents'),
      value: 0,
      icon: 'calendar-month-outline',
      color: colors.gold.dark,
      route: 'Events',
      module: 'events',
    },
    {
      title: t('admin.statDonations'),
      value: 0,
      icon: 'hand-heart-outline',
      color: colors.primary.maroon,
      route: 'Donations',
      module: 'donations',
    },
    {
      title: t('admin.statVolunteers'),
      value: 0,
      icon: 'account-heart-outline',
      color: colors.accent.sage,
      route: 'VolunteersStack',
      module: 'volunteers',
    },
  ]);
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(DEFAULT_SNAPSHOT);
  const [myAssignments, setMyAssignments] = useState<MyAssignment[]>([]);

  const countRecords = (data: unknown) => {
    if (!Array.isArray(data)) return 0;
    return data.filter((item) => item && typeof item === 'object' && (item as { isDeleted?: boolean }).isDeleted !== true).length;
  };

  const fetchOverview = useCallback(async () => {
    try {
      const [usersRes, eventsRes, donationsRes, volunteersRes, messagesRes, appointmentsRes, notesRes, sevaRes] =
        await Promise.allSettled([
          api.get('/users'),
          api.get('/events'),
          api.get('/donate'),
          api.get('/volunteer'),
          api.get('/connect'),
          api.get('/scheduleRegistration'),
          api.get('/smart-notes'),
          api.get('/seva-tasks'),
        ]);

      const topLevelResponses = [usersRes, eventsRes, donationsRes, volunteersRes];
      setStats((current) =>
        current.map((stat, index) => {
          const response = topLevelResponses[index];
          if (response.status === 'fulfilled') {
            return {
              ...stat,
              value: countRecords(response.value.data),
            };
          }
          return stat;
        }),
      );

      const listFrom = (result: PromiseSettledResult<any>) =>
        result.status === 'fulfilled' && Array.isArray(result.value.data) ? result.value.data : [];

      const messageItems = listFrom(messagesRes);
      const appointmentItems = listFrom(appointmentsRes);
      const noteItems = listFrom(notesRes);
      const sevaItems = listFrom(sevaRes);
      const activeSeva = ['open', 'assigned', 'in_progress', 'blocked'];

      setSnapshot({
        prayerRequests: messageItems.filter((item: any) => (item.status || 'new') === 'new').length,
        appointments: appointmentItems.filter((item: any) => item.status === 'Pending').length,
        smartNotes: noteItems.filter((item: any) => item.assignmentStatus !== 'completed').length,
        sevaTasks: sevaItems.filter((item: any) => activeSeva.includes(item.status)).length,
      });

      const mineNotes: MyAssignment[] = noteItems
        .filter((item: any) => isAssignedToAdmin(item, admin) && item.assignmentStatus !== 'completed')
        .map((item: any) => ({
          id: `note-${item._id}`,
          title: item.title || 'Smart note',
          detail: `Smart note · ${(item.assignmentStatus || 'assigned').replace('_', ' ')}`,
          route: 'SmartNotes',
        }));
      const mineTasks: MyAssignment[] = sevaItems
        .filter((item: any) => isAssignedToAdmin(item, admin) && item.status !== 'completed')
        .map((item: any) => ({
          id: `seva-${item._id}`,
          title: item.title || 'Seva task',
          detail: `Seva board · ${(item.status || 'assigned').replace('_', ' ')}`,
          route: 'SevaBoardStack',
        }));
      setMyAssignments([...mineNotes, ...mineTasks]);
    } catch {
      // Keep dashboard resilient if a slice fails.
    }
  }, [admin]);

  useFocusEffect(
    useCallback(() => {
      fetchOverview();
    }, [fetchOverview]),
  );

  useEffect(() => {
    setStats((current) => [
      { ...current[0], title: t('admin.statUsers') },
      { ...current[1], title: t('admin.statEvents') },
      { ...current[2], title: t('admin.statDonations') },
      { ...current[3], title: t('admin.statVolunteers') },
    ]);
  }, [t]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOverview();
    setRefreshing(false);
  };

  const focusCards = useMemo<FocusCard[]>(
    () => [
      {
        label: 'Prayer inbox',
        count: snapshot.prayerRequests,
        icon: 'hands-pray',
        route: 'MessagesStack',
        module: 'messages',
        color: colors.primary.saffron,
        meta: 'Fresh requests waiting for a reply',
      },
      {
        label: 'Appointments',
        count: snapshot.appointments,
        icon: 'clipboard-text-clock-outline',
        route: 'AppointmentInboxStack',
        module: 'schedule',
        color: colors.primary.saffron,
        meta: 'Pending approvals and follow-up',
      },
      {
        label: 'Smart notes',
        count: snapshot.smartNotes,
        icon: 'note-text-outline',
        route: 'SmartNotes',
        module: 'smartNotes',
        color: colors.primary.maroon,
        meta: 'Assigned work still open',
      },
      {
        label: 'Seva board',
        count: snapshot.sevaTasks,
        icon: 'clipboard-check-outline',
        route: 'SevaBoardStack',
        module: 'sevaBoard',
        color: colors.gold.dark,
        meta: 'Tasks due or in progress',
      },
    ],
    [snapshot],
  );

  const openRoute = (route: string) => {
    const names = navigation.getState?.()?.routeNames ?? [];
    if (names.includes(route)) {
      navigation.navigate(route);
      return;
    }
    let parent = navigation.getParent?.();
    while (parent) {
      const parentNames = parent.getState?.()?.routeNames ?? [];
      if (parentNames.includes(route)) {
        parent.navigate(route);
        return;
      }
      parent = parent.getParent?.();
    }
    navigation.navigate(route);
  };

  const quickActions = [
    { label: 'Create event', subtitle: 'Add a public event quickly', route: 'Events', icon: 'calendar-plus' },
    { label: 'Send broadcast', subtitle: 'Push an urgent update', route: 'BroadcasterStack', icon: 'bullhorn-outline' },
    { label: 'Review schedule', subtitle: 'Edit travel and appointment windows', route: 'ScheduleStack', icon: 'calendar-clock' },
    { label: 'Open donations', subtitle: 'Check campaigns and receipts', route: 'Donations', icon: 'cash-multiple' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary.saffron}
          colors={[colors.primary.saffron]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      <AdminHero
        compact
        title={homeTitle}
        subtitle="Daily approvals, content, tasks, and communications all move from here."
        badge={(role || admin?.role || 'admin').toUpperCase()}
        actions={[
          { label: 'Refresh', icon: 'refresh', onPress: onRefresh },
          { label: 'Logout', icon: 'logout', onPress: logout },
        ]}
      />

      <View style={styles.heroGap} />

      <AdminSectionHeader
        title="Priority work"
        subtitle="These are the sections most likely to need attention today."
      />
      <View style={styles.metricGrid}>
        {focusCards
          .filter((item) => canAccessModule(item.module))
          .map((item) => (
            <AdminMetricCard
              key={item.label}
              label={item.label}
              value={item.count}
              icon={item.icon}
              tone={item.color}
              meta={item.meta}
              onPress={() => openRoute(item.route)}
            />
          ))}
      </View>

      <AdminSectionHeader
        title="Platform snapshot"
        subtitle="Top-level counts across the modules your team uses most."
      />
      <View style={styles.metricGrid}>
        {stats
          .filter((item) => canAccessModule(item.module))
          .map((stat) => (
            <AdminMetricCard
              key={stat.title}
              label={stat.title}
              value={stat.value}
              icon={stat.icon}
              tone={stat.color}
              onPress={() => openRoute(stat.route)}
            />
          ))}
      </View>

      <AdminSectionHeader
        title="Quick launch"
        subtitle="Jump into the most common daily actions without digging through menus."
      />
      {quickActions.map((action) => (
        <TouchableOpacity key={action.label} onPress={() => openRoute(action.route)} activeOpacity={0.85}>
          <AdminSurface style={styles.quickActionCard}>
            <View style={[styles.quickIconWrap, { backgroundColor: `${colors.primary.saffron}14` }]}>
              <Icon name={action.icon as any} size={22} color={colors.primary.saffron} />
            </View>
            <View style={styles.quickCopy}>
              <Text style={styles.quickTitle}>{action.label}</Text>
              <Text style={styles.quickSubtitle}>{action.subtitle}</Text>
            </View>
            <Icon name="chevron-right" size={22} color={colors.text.secondary} />
          </AdminSurface>
        </TouchableOpacity>
      ))}

      <AdminSectionHeader
        title="Assigned to you"
        subtitle="Smart notes and seva tasks that name you."
      />
      {myAssignments.length === 0 ? (
        <AdminSurface style={styles.emptyAssignment}>
          <Text style={styles.emptyAssignmentText}>Nothing is assigned to you right now.</Text>
        </AdminSurface>
      ) : (
        myAssignments.map((item) => (
          <TouchableOpacity key={item.id} onPress={() => openRoute(item.route)} activeOpacity={0.85}>
            <AdminSurface style={styles.assignmentCard}>
              <View style={styles.quickCopy}>
                <Text style={styles.quickTitle}>{item.title}</Text>
                <Text style={styles.quickSubtitle}>{item.detail}</Text>
              </View>
              <Icon name="chevron-right" size={22} color={colors.text.secondary} />
            </AdminSurface>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.parchment,
  },
  content: {
    padding: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: TAB_BAR_CLEARANCE,
  },
  heroGap: {
    height: spacing.md,
  },
  languageWrap: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  quickActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  quickCopy: {
    flex: 1,
  },
  quickTitle: {
    ...typography.titleSm,
    color: colors.text.primary,
  },
  quickSubtitle: {
    ...typography.bodySm,
    color: colors.text.secondary,
    marginTop: 2,
  },
  assignmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  emptyAssignment: {
    marginBottom: spacing.md,
  },
  emptyAssignmentText: {
    ...typography.body,
    color: colors.text.secondary,
  },
});
