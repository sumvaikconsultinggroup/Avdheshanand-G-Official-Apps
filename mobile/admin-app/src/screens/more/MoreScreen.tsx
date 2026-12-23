import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { Button, confirm, Empty, IconName, Initials, ScreenTitle, SearchBar, surface, useBottomSpace } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { ModuleId, ROLE_LABELS, usePermissions } from '../../context/PermissionContext';
import { colors, spacing, tints, typography } from '../../theme';

interface Entry {
  label: string;
  /** Other words people might search for. */
  also: string;
  icon: IconName;
  route: string;
  params?: object;
  module: ModuleId;
  /** Lives on another tab, so it is only listed when searched for. */
  elsewhere?: boolean;
}

const GROUPS: { title: string; items: Entry[] }[] = [
  {
    title: 'Work',
    items: [
      { label: 'Schedule', also: 'dates travel programme calendar', icon: 'calendar-clock-outline', route: 'ScheduleStack', module: 'schedule' },
      { label: 'Send a notification', also: 'broadcast push whatsapp message everyone', icon: 'bell-ring-outline', route: 'BroadcasterStack', module: 'notifications' },
      { label: 'Seva tasks', also: 'board duty work assign', icon: 'clipboard-check-outline', route: 'SevaBoardStack', module: 'sevaBoard' },
      { label: 'Notes', also: 'smart notes reminder', icon: 'note-text-outline', route: 'SmartNotesStack', module: 'smartNotes' },
      { label: 'Meeting requests', also: 'appointments inbox visits', icon: 'calendar-account-outline', route: 'Inbox', params: { section: 'appointments' }, module: 'schedule', elsewhere: true },
      { label: 'Prayers and messages', also: 'inbox contact connect', icon: 'hands-pray', route: 'Inbox', params: { section: 'prayers' }, module: 'messages', elsewhere: true },
      { label: 'Mantra Diksha applications', also: 'inbox initiation', icon: 'meditation', route: 'Inbox', params: { section: 'diksha' }, module: 'mantraDiksha', elsewhere: true },
      { label: 'Events', also: 'programme katha satsang', icon: 'calendar-blank-outline', route: 'Events', module: 'events', elsewhere: true },
      { label: 'Donations and campaigns', also: 'money payments receipts', icon: 'hand-heart-outline', route: 'Donations', module: 'donations', elsewhere: true },
    ],
  },
  {
    title: 'App and website',
    items: [
      { label: 'Articles', also: 'blog writing news', icon: 'newspaper-variant-outline', route: 'ArticlesStack', module: 'articles' },
      { label: 'Video series', also: 'youtube videos', icon: 'movie-open-outline', route: 'VideosStack', module: 'videos' },
      { label: 'Podcasts', also: 'audio episodes', icon: 'microphone-outline', route: 'PodcastsStack', module: 'podcasts' },
      { label: 'Books', also: 'shop stock price', icon: 'book-open-page-variant-outline', route: 'BooksStack', module: 'books' },
      { label: 'Rooms', also: 'booking stay ashram', icon: 'bed-outline', route: 'RoomsStack', module: 'rooms' },
    ],
  },
  {
    title: 'People',
    items: [
      { label: 'Devotees', also: 'users accounts', icon: 'account-multiple-outline', route: 'UsersStack', module: 'users' },
      { label: 'Volunteers', also: 'sevak', icon: 'account-heart-outline', route: 'VolunteersStack', module: 'volunteers' },
      { label: 'Chapters', also: 'groups chat rooms', icon: 'forum-outline', route: 'ChaptersStack', module: 'chapters' },
      { label: 'Diksha register', also: 'offline records', icon: 'book-account-outline', route: 'OfflineDikshaStack', module: 'offlineDiksha' },
      { label: 'Team', also: 'staff roles permissions access', icon: 'shield-account-outline', route: 'TeamStack', module: 'users' },
    ],
  },
];

export function MoreScreen({ navigation }: any) {
  const bottom = useBottomSpace();
  const { admin, logout } = useAuth();
  const { role, canAccessModule } = usePermissions();
  const [query, setQuery] = useState('');
  const [leaving, setLeaving] = useState(false);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!canAccessModule(item.module)) return false;
      if (!words.length) return !item.elsewhere;
      const text = `${item.label} ${item.also}`.toLowerCase();
      return words.every((word) => text.includes(word));
    }),
  })).filter((group) => group.items.length);

  const signOut = async () => {
    const yes = await confirm({ title: 'Sign out?', message: 'You will need your username and password to come back in.', confirmLabel: 'Sign out', cancelLabel: 'Stay' });
    if (!yes) return;
    setLeaving(true);
    await logout();
  };

  const name = admin?.name || admin?.username || 'Admin';
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: bottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.head}>
        <ScreenTitle title="More" />
        <SearchBar value={query} onChange={setQuery} placeholder="Find a section" />
      </View>

      <View style={styles.groups}>
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.heading} accessibilityRole="header">
              {group.title}
            </Text>
            <View style={surface.card}>
              {group.items.map((item, index) => (
                <Pressable
                  key={item.label}
                  onPress={() => navigation.navigate(item.route, item.params)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.row, index > 0 && styles.divided, pressed && styles.pressed]}
                >
                  <View style={styles.icon}>
                    <Icon name={item.icon} size={22} color={colors.primary.saffron} />
                  </View>
                  <Text style={styles.label}>{item.label}</Text>
                  <Icon name="chevron-right" size={22} color={colors.border.field} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {!groups.length ? <Empty icon="magnify-close" title={`Nothing found for “${query.trim()}”`} action="Clear search" onAction={() => setQuery('')} /> : null}

        {words.length ? null : (
          <View style={[surface.card, styles.account]}>
            <View style={styles.person}>
              <Initials name={name} />
              <View style={styles.personText}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.role}>{ROLE_LABELS[role]}</Text>
              </View>
            </View>
            <Button title="Sign out" icon="logout" variant="secondary" onPress={signOut} loading={leaving} />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  head: { gap: spacing.smd },
  groups: { gap: spacing.lg, paddingTop: spacing.lg },
  group: { gap: spacing.sm },
  heading: { ...typography.title, color: colors.text.primary },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingHorizontal: spacing.smd, paddingVertical: spacing.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  pressed: { backgroundColor: colors.background.cream },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: tints.brand },
  label: { ...typography.titleSm, flex: 1, color: colors.text.primary },
  account: { padding: spacing.md, gap: spacing.md },
  person: { flexDirection: 'row', alignItems: 'center', gap: spacing.smd },
  personText: { flex: 1 },
  name: { ...typography.titleSm, color: colors.text.primary },
  role: { ...typography.bodySm, color: colors.text.secondary },
});
