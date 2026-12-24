import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Button, DateLeaf, IconName, Press, Stats, surface, toast, useBottomSpace } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { InboxSection, useInbox } from '../../context/InboxContext';
import { ModuleId, usePermissions } from '../../context/PermissionContext';
import api from '../../services/api';
import { borderRadius, colors, fonts, shadows, spacing, typography } from '../../theme';
import { Event } from '../../types';
import { isAssignedToAdmin } from '../../utils/assignedToMe';
import { daysFromToday, formatNumber, relativeDayInline } from '../../utils/format';

const PHOTO = require('../../../assets/images/har-ki-pauri.webp');

const WAITING: Record<InboxSection, { icon: IconName; one: string; many: string }> = {
  appointments: { icon: 'calendar-account-outline', one: 'meeting request', many: 'meeting requests' },
  prayers: { icon: 'hands-pray', one: 'new prayer or message', many: 'new prayers and messages' },
  diksha: { icon: 'meditation', one: 'Diksha application', many: 'Diksha applications' },
  volunteers: { icon: 'account-heart-outline', one: 'volunteer to approve', many: 'volunteers to approve' },
};

interface Shortcut {
  title: string;
  icon: IconName;
  module: ModuleId;
  route: string;
}

const SHORTCUTS: Shortcut[] = [
  { title: 'New event', icon: 'calendar-plus', module: 'events', route: 'Events' },
  { title: 'Notify', icon: 'bell-ring-outline', module: 'notifications', route: 'BroadcasterStack' },
  { title: 'New article', icon: 'pencil-plus-outline', module: 'articles', route: 'ArticlesStack' },
  { title: 'New task', icon: 'clipboard-plus-outline', module: 'sevaBoard', route: 'SevaBoardStack' },
];

interface MyWork {
  id: string;
  title: string;
  detail: string;
  late: boolean;
  route: string;
}

const rowsOf = (result: PromiseSettledResult<any>, pick?: (data: any) => any): any[] => {
  if (result.status !== 'fulfilled') return [];
  const rows = pick ? pick(result.value.data) : result.value.data;
  return Array.isArray(rows) ? rows.filter((row) => row && row.isDeleted !== true) : [];
};

const NOTHING = () => Promise.resolve({ data: [] });

export function DashboardScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const bottom = useBottomSpace();
  const focused = useIsFocused();
  const { admin } = useAuth();
  const { can, canAccessModule } = usePermissions();
  const { counts, total, sections, failed, refresh: refreshInbox } = useInbox();
  const [events, setEvents] = useState<Event[]>([]);
  const [work, setWork] = useState<MyWork[]>([]);
  const [totals, setTotals] = useState<{ label: string; value: number; route: string }[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [pastPhoto, setPastPhoto] = useState(false);

  const load = useCallback(
    async (byHand = false) => {
      const ask = (module: ModuleId, path: string) => (canAccessModule(module) ? api.get(path) : NOTHING());
      const [eventsRes, notesRes, sevaRes, usersRes, volunteersRes, campaignsRes] = await Promise.allSettled([
        ask('events', '/events'),
        ask('smartNotes', '/smart-notes'),
        ask('sevaBoard', '/seva-tasks'),
        ask('users', '/users'),
        ask('volunteers', '/volunteer'),
        ask('donations', '/donate'),
      ]);

      setEvents(
        rowsOf(eventsRes, (d) => d?.events || d)
          .filter((event) => (daysFromToday(event.eventDate) ?? -1) >= 0)
          .sort((a, b) => (daysFromToday(a.eventDate) ?? 0) - (daysFromToday(b.eventDate) ?? 0))
          .slice(0, 3),
      );
      setWork([
        ...rowsOf(sevaRes)
          .filter((task) => isAssignedToAdmin(task, admin) && task.status !== 'completed')
          .map((task) => {
            const days = daysFromToday(task.dueDate);
            return {
              id: `seva-${task._id}`,
              title: task.title || 'Seva task',
              detail: days === null ? 'Seva task' : days < 0 ? 'Overdue seva task' : `Seva task, due ${relativeDayInline(task.dueDate)}`,
              late: days !== null && days < 0,
              route: 'SevaBoardStack',
            };
          }),
        ...rowsOf(notesRes)
          .filter((note) => isAssignedToAdmin(note, admin) && note.assignmentStatus !== 'completed')
          .map((note) => ({ id: `note-${note._id}`, title: note.title || 'Note', detail: 'Note for you', late: false, route: 'SmartNotesStack' })),
      ]);
      setTotals([
        ...(usersRes.status === 'fulfilled' && canAccessModule('users') ? [{ label: 'Devotees', value: rowsOf(usersRes, (d) => d?.users || d).length, route: 'UsersStack' }] : []),
        ...(volunteersRes.status === 'fulfilled' && canAccessModule('volunteers') ? [{ label: 'Volunteers', value: rowsOf(volunteersRes).filter((v) => v.isApproved).length, route: 'VolunteersStack' }] : []),
        ...(campaignsRes.status === 'fulfilled' && canAccessModule('donations') ? [{ label: 'Campaigns', value: rowsOf(campaignsRes).length, route: 'Donations' }] : []),
      ]);
      if (byHand && [eventsRes, notesRes, sevaRes].every((r) => r.status === 'rejected')) {
        toast('Could not refresh. Check your internet connection.', 'bad');
      }
    },
    [admin, canAccessModule],
  );

  useFocusEffect(
    useCallback(() => {
      load();
      refreshInbox();
    }, [load, refreshInbox]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([load(true), refreshInbox()]);
    setRefreshing(false);
  };

  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const waiting = sections.filter((id) => (counts[id] || 0) > 0);
  const known = sections.every((id) => counts[id] !== undefined);
  const shortcuts = SHORTCUTS.filter((s) => can(s.module, 'create'));
  const row = (index: number) => ({ pressed }: { pressed: boolean }) => [styles.row, index > 0 && styles.divided, pressed && styles.pressed];

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style={pastPhoto ? 'dark' : 'light'} /> : null}
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottom }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => setPastPhoto(e.nativeEvent.contentOffset.y > 130)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} progressViewOffset={insets.top} colors={[colors.primary.saffron]} tintColor={colors.text.white} />}
      >
        <View style={[styles.hero, { height: insets.top + 176 }]}>
          <Image source={PHOTO} style={styles.photo} contentFit="cover" contentPosition={{ top: '42%', left: '34%' }} accessibilityLabel="Har Ki Pauri, Haridwar" />
          <LinearGradient colors={['rgba(43,12,10,0.42)', 'rgba(43,12,10,0)', 'rgba(43,12,10,0.66)', 'rgba(43,12,10,0.88)']} locations={[0, 0.3, 0.62, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroText}>
            <Text style={styles.greeting} numberOfLines={2} accessibilityRole="header">
              Hari Om, {admin?.name || admin?.username || 'Admin'}
            </Text>
            <Text style={styles.today}>{today}</Text>
          </View>
        </View>

        <View style={styles.body}>
          {sections.length ? (
            <View style={[surface.card, styles.lift]}>
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle} accessibilityRole="header">
                  {total > 0 ? 'Waiting for you' : known ? 'All caught up' : failed ? 'Could not check the inbox' : 'Checking the inbox…'}
                </Text>
                {total > 0 ? <Text style={styles.cardTotal}>{formatNumber(total)}</Text> : null}
              </View>
              {waiting.map((id, index) => {
                const count = counts[id] || 0;
                return (
                  <Pressable key={id} onPress={() => navigation.navigate('Inbox', { section: id })} accessibilityRole="button" style={row(index + 1)}>
                    <Icon name={WAITING[id].icon} size={24} color={colors.primary.maroon} />
                    <Text style={[styles.rowTitle, styles.grow]}>{count === 1 ? WAITING[id].one[0].toUpperCase() + WAITING[id].one.slice(1) : WAITING[id].many[0].toUpperCase() + WAITING[id].many.slice(1)}</Text>
                    <Text style={styles.count}>{formatNumber(count)}</Text>
                    <Icon name="chevron-right" size={22} color={colors.border.field} />
                  </Pressable>
                );
              })}
              {total === 0 && !known && !failed
                ? sections.map((id) => (
                    // Holds the room the rows will take, so nothing jumps when they arrive.
                    <View key={id} style={[styles.row, styles.divided]} accessible={false}>
                      <Icon name={WAITING[id].icon} size={24} color={colors.border.maroon} />
                      <View style={styles.bone} />
                    </View>
                  ))
                : null}
              {total === 0 && known ? <Text style={styles.calm}>No requests need an answer right now.</Text> : null}
              {total === 0 && !known && failed ? (
                <>
                  <Text style={styles.calm}>Check your internet connection, then try again.</Text>
                  <Button title="Try again" variant="secondary" loading={refreshing} onPress={refresh} style={styles.retry} />
                </>
              ) : null}
            </View>
          ) : null}

          {shortcuts.length ? (
            <View style={styles.shortcuts}>
              {shortcuts.map((shortcut) => (
                <Press key={shortcut.title} onPress={() => navigation.navigate(shortcut.route, { create: true })} label={shortcut.title} wrapStyle={styles.shortcutWrap} style={styles.shortcut}>
                  <View style={styles.shortcutIcon}>
                    <Icon name={shortcut.icon} size={24} color={colors.primary.saffron} />
                  </View>
                  <Text style={styles.shortcutText} numberOfLines={2} maxFontSizeMultiplier={1.3}>
                    {shortcut.title}
                  </Text>
                </Press>
              ))}
            </View>
          ) : null}

          {work.length ? (
            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">
                Your tasks
              </Text>
              <View style={surface.card}>
                {work.slice(0, 5).map((item, index) => (
                  <Pressable key={item.id} onPress={() => navigation.navigate(item.route)} accessibilityRole="button" style={row(index)}>
                    <View style={styles.grow}>
                      <Text style={styles.rowTitle} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <Text style={[styles.rowDetail, item.late && styles.late]}>{item.detail}</Text>
                    </View>
                    <Icon name="chevron-right" size={22} color={colors.border.field} />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {events.length ? (
            <View style={styles.section}>
              <View style={styles.headingRow}>
                <Text style={styles.heading} accessibilityRole="header">
                  Coming up
                </Text>
                <Button title="All events" variant="quiet" onPress={() => navigation.navigate('Events')} />
              </View>
              <View style={surface.card}>
                {events.map((event, index) => (
                  <Pressable key={event._id} onPress={() => navigation.navigate('Events')} accessibilityRole="button" style={row(index)}>
                    <DateLeaf value={event.eventDate} />
                    <View style={styles.grow}>
                      <Text style={styles.rowTitle} numberOfLines={2}>
                        {event.eventName}
                      </Text>
                      <Text style={styles.rowDetail} numberOfLines={1}>
                        {event.eventLocation}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {totals.length ? (
            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">
                At a glance
              </Text>
              <Stats items={totals.map((entry) => ({ label: entry.label, value: formatNumber(entry.value), onPress: () => navigation.navigate(entry.route) }))} />
            </View>
          ) : null}
        </View>
      </ScrollView>
      {pastPhoto ? <View style={[styles.statusStrip, { height: insets.top }]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  hero: { justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: colors.primary.deepRed },
  photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  statusStrip: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background.parchment },
  heroText: { paddingHorizontal: spacing.page, paddingBottom: 48 },
  greeting: { ...typography.hero, fontSize: 26, lineHeight: 38, color: colors.text.white },
  today: { ...typography.body, color: '#F7E6DE' },
  body: { paddingHorizontal: spacing.page, gap: 28 },
  lift: { marginTop: -32, ...shadows.soft },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.smd },
  cardTitle: { ...typography.title, flex: 1, color: colors.text.primary },
  cardTotal: { ...typography.label, fontFamily: fonts.semibold, minWidth: 28, textAlign: 'center', paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: 14, overflow: 'hidden', color: colors.text.white, backgroundColor: colors.primary.saffron },
  retry: { alignSelf: 'flex-start', marginHorizontal: spacing.md, marginBottom: spacing.md },
  calm: { ...typography.body, color: colors.text.secondary, paddingHorizontal: spacing.md, paddingBottom: spacing.md, marginTop: -spacing.sm },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.md, paddingVertical: spacing.smd },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  pressed: { backgroundColor: colors.background.cream },
  bone: { height: 14, width: '55%', borderRadius: 7, backgroundColor: colors.background.sandstone },
  grow: { flex: 1 },
  rowTitle: { ...typography.titleSm, color: colors.text.primary },
  rowDetail: { ...typography.bodySm, color: colors.text.secondary },
  late: { color: colors.status.error, fontFamily: fonts.medium },
  count: { ...typography.title, color: colors.text.primary },
  shortcuts: { flexDirection: 'row', gap: spacing.sm },
  shortcutWrap: { flex: 1, maxWidth: 110 },
  shortcut: { alignItems: 'center', gap: spacing.sm, minHeight: 88 },
  shortcutIcon: { width: 56, height: 56, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border.gold, backgroundColor: colors.background.warmWhite },
  shortcutText: { ...typography.micro, textAlign: 'center', color: colors.text.primary },
  section: { gap: spacing.smd },
  heading: { ...typography.title, color: colors.text.primary },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -20, marginVertical: -10, minHeight: 48 },
});
