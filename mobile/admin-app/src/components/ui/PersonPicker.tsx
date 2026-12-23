import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import api from '../../services/api';
import { usePermissions } from '../../context/PermissionContext';
import { colors, spacing, typography } from '../../theme';
import { Field } from './form';
import { Initials, SearchBar, surface } from './list';

export interface Person {
  id: string;
  name: string;
  detail: string;
  kind: 'team' | 'volunteer';
}

const listOf = (result: PromiseSettledResult<any>): any[] => {
  if (result.status !== 'fulfilled') return [];
  const rows = result.value.data?.data || result.value.data;
  return Array.isArray(rows) ? rows : [];
};

/** Team members, and approved volunteers when asked for. A list this person may not see is skipped. */
export function usePeople(withVolunteers = false): Person[] {
  const { canAccessModule } = usePermissions();
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    let live = true;
    const none = Promise.resolve({ data: [] });
    Promise.allSettled([
      canAccessModule('users') ? api.get('/admin/team') : none,
      withVolunteers && canAccessModule('volunteers') ? api.get('/volunteer?approved=true') : none,
    ]).then(([team, volunteers]) => {
      if (!live) return;
      setPeople([
        ...listOf(team)
          .filter((m) => m.isActive !== false)
          .map((m) => ({ id: m._id, name: m.name || m.username || 'Team member', detail: 'Team', kind: 'team' as const })),
        ...listOf(volunteers).map((v) => ({ id: v._id, name: v.fullName || 'Volunteer', detail: ['Volunteer', v.city || v.location].filter(Boolean).join(', '), kind: 'volunteer' as const })),
      ]);
    });
    return () => {
      live = false;
    };
  }, [canAccessModule, withVolunteers]);
  return people;
}

const SHOWN = 6;

/** Picks who is responsible. Shows a few names, and search finds the rest. */
export function PersonPicker({
  label,
  people,
  id,
  name,
  onPick,
  nobody,
  hint,
  locked,
}: {
  label: string;
  people: Person[];
  id: string;
  name: string;
  onPick: (person: Person | null) => void;
  /** What leaving it empty means. */
  nobody: string;
  hint?: string;
  locked?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return people.filter((p) => words.every((w) => `${p.name} ${p.detail}`.toLowerCase().includes(w)));
  }, [people, query]);

  const pick = (person: Person | null) => {
    onPick(person);
    setOpen(false);
    setQuery('');
  };

  return (
    <Field label={label} hint={hint}>
      <View style={surface.card}>
        <Pressable onPress={() => setOpen((v) => !v)} disabled={locked} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${label}, ${name || nobody}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          {name ? <Initials name={name} size={36} /> : <Icon name="account-question-outline" size={26} color={colors.text.secondary} style={styles.none} />}
          <Text style={styles.name}>{name || nobody}</Text>
          {locked ? null : <Icon name={open ? 'chevron-up' : 'chevron-down'} size={24} color={colors.text.secondary} />}
        </Pressable>
        {open ? (
          <View>
            {people.length > SHOWN ? (
              <View style={styles.search}>
                <SearchBar value={query} onChange={setQuery} placeholder="Search by name or city" />
              </View>
            ) : null}
            {name ? (
              <Pressable onPress={() => pick(null)} accessibilityRole="button" style={({ pressed }) => [styles.row, styles.divided, pressed && styles.pressed]}>
                <Icon name="account-off-outline" size={26} color={colors.text.secondary} style={styles.none} />
                <Text style={styles.name}>{nobody}</Text>
              </Pressable>
            ) : null}
            {matches.slice(0, SHOWN).map((person) => (
              <Pressable key={`${person.kind}-${person.id}`} onPress={() => pick(person)} accessibilityRole="button" accessibilityState={{ selected: person.id === id }} style={({ pressed }) => [styles.row, styles.divided, pressed && styles.pressed]}>
                <Initials name={person.name} size={36} />
                <View style={styles.grow}>
                  <Text style={styles.name}>{person.name}</Text>
                  <Text style={styles.detail}>{person.detail}</Text>
                </View>
                {person.id === id ? <Icon name="check" size={22} color={colors.primary.saffron} /> : null}
              </Pressable>
            ))}
            {matches.length > SHOWN ? <Text style={styles.more}>{matches.length - SHOWN} more. Type a name to find them.</Text> : null}
            {!matches.length ? <Text style={styles.more}>{people.length ? 'Nobody matches that name.' : 'No people to choose from yet.'}</Text> : null}
          </View>
        ) : null}
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.smd, paddingHorizontal: spacing.smd, paddingVertical: spacing.sm },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  pressed: { backgroundColor: colors.background.cream },
  none: { width: 36, textAlign: 'center' },
  grow: { flex: 1 },
  name: { ...typography.titleSm, flex: 1, color: colors.text.primary },
  detail: { ...typography.bodySm, color: colors.text.secondary },
  search: { paddingHorizontal: spacing.smd, paddingBottom: spacing.smd },
  more: { ...typography.bodySm, color: colors.text.secondary, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border.gold },
});
