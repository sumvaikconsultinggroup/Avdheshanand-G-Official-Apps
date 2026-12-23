import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { IconName, ScreenTitle } from '../../components/ui';
import { InboxSection, useInbox } from '../../context/InboxContext';
import { borderRadius, colors, spacing, typography } from '../../theme';
import { MantraDikshaScreen } from '../diksha/MantraDikshaScreen';
import { MessagesScreen } from '../messages/MessagesScreen';
import { AppointmentInboxScreen } from '../schedule/AppointmentInboxScreen';
import { VolunteersScreen } from '../volunteers/VolunteersScreen';

const VIEWS: Record<InboxSection, { label: string; icon: IconName; Body: React.ComponentType }> = {
  appointments: { label: 'Meetings', icon: 'calendar-account-outline', Body: AppointmentInboxScreen },
  prayers: { label: 'Prayers', icon: 'hands-pray', Body: MessagesScreen },
  diksha: { label: 'Diksha', icon: 'meditation', Body: MantraDikshaScreen },
  volunteers: { label: 'Volunteers', icon: 'account-heart-outline', Body: VolunteersScreen },
};

/** Everything a devotee has asked for, in one place, with what is still waiting on top. */
export function InboxScreen({ route }: any) {
  const { sections, counts } = useInbox();
  const asked = route.params?.section as InboxSection | undefined;
  const [section, setSection] = useState<InboxSection | undefined>(asked);
  useEffect(() => {
    if (asked) setSection(asked);
  }, [asked, route.params]);

  const current = section && sections.includes(section) ? section : sections[0];
  if (!current) return null;
  const { Body } = VIEWS[current];

  return (
    <View style={styles.screen}>
      <View style={styles.head}>
        <ScreenTitle title="Inbox" />
        <View style={styles.tabs} accessibilityRole="tablist">
          {sections.map((id) => {
            const on = id === current;
            const waiting = counts[id] || 0;
            return (
              <Pressable
                key={id}
                onPress={() => setSection(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={waiting ? `${VIEWS[id].label}, ${waiting} waiting` : VIEWS[id].label}
                style={[styles.tab, on && styles.tabOn]}
              >
                <View style={styles.tabTop}>
                  <Icon name={VIEWS[id].icon} size={24} color={on ? colors.text.white : colors.primary.saffron} />
                  {waiting ? <Text style={[styles.count, on && styles.onText]} maxFontSizeMultiplier={1.2}>{waiting > 99 ? '99+' : waiting}</Text> : null}
                </View>
                <Text style={[styles.label, on && styles.onText]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.2}>
                  {VIEWS[id].label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Body key={current} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  head: { paddingHorizontal: spacing.md, gap: spacing.smd, paddingBottom: spacing.sm },
  tabs: { flexDirection: 'row', gap: spacing.sm },
  tab: {
    flex: 1,
    minHeight: 72,
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border.gold,
    backgroundColor: colors.background.warmWhite,
  },
  tabOn: { backgroundColor: colors.primary.saffron, borderColor: colors.primary.saffron },
  tabTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { fontSize: 18, lineHeight: 24, fontWeight: '700', color: colors.primary.saffron, fontVariant: ['tabular-nums'] },
  label: { ...typography.micro, fontSize: 13, color: colors.text.primary },
  onText: { color: colors.text.white },
});
