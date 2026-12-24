import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import api from '../../services/api';
import { errorText, initialsOf, parseDate } from '../../utils/format';
import { borderRadius, colors, fonts, spacing, tints, Tone, toneText, TOUCH, typography } from '../../theme';
import { PagedFlatList } from '../common/PagedFlatList';
import { Button, Fab, IconName, useBottomSpace } from './buttons';
import { toast, useReducedMotion } from './feedback';

// ─── Data ────────────────────────────────────────────────────────────

export interface ListState<T> {
  items: T[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
}

/** Loads a list, and quietly loads it again whenever its screen comes back into view. */
export function useList<T>(path: string | null, what: string, pick?: (data: any) => any): ListState<T> {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const loaded = useRef(false);
  const pickRef = useRef(pick);
  pickRef.current = pick;

  const load = useCallback(
    async (byHand: boolean) => {
      if (!path) {
        setLoading(false);
        return;
      }
      const turn = ++latest.current;
      try {
        const { data } = await api.get(path);
        if (turn !== latest.current) return;
        const rows = pickRef.current ? pickRef.current(data) : data;
        setItems(Array.isArray(rows) ? rows.filter((row: any) => row && row.isDeleted !== true) : []);
        setError(null);
        loaded.current = true;
      } catch (err) {
        if (turn !== latest.current) return;
        const message = errorText(err, `Check your internet connection, then try again.`);
        setError(message);
        if (byHand && loaded.current) toast(`Could not refresh ${what}.`, 'bad');
      } finally {
        if (turn === latest.current) setLoading(false);
      }
    },
    [path, what],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
    }, [load]),
  );

  const reload = useCallback(() => load(true), [load]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  }, [load]);

  return { items, loading, refreshing, error: loaded.current ? null : error, reload, refresh };
}

// ─── Pieces ──────────────────────────────────────────────────────────

/** Big title for the five tab screens. Pushed screens use the native header instead. */
export function ScreenTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.titleRow, { paddingTop: insets.top + spacing.sm }]}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (text: string) => void; placeholder: string }) {
  return (
    <View style={styles.search}>
      <Icon name="magnify" size={22} color={colors.text.secondary} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.text.secondary}
        selectionColor={colors.primary.saffron}
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel={placeholder}
        style={styles.searchInput}
      />
      {value ? (
        <Pressable onPress={() => onChange('')} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}>
          <Icon name="close-circle" size={20} color={colors.text.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export interface Filter<T> {
  id: string;
  label: string;
  test: (item: T) => boolean;
}

/** Filters wrap onto a second line rather than being cut off at the edge. */
export function FilterChips({ options, value, onChange }: { options: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={option.count === undefined ? option.label : `${option.label}, ${option.count}`}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{option.label}</Text>
            {option.count === undefined ? null : <Text style={[styles.chipCount, on && styles.chipTextOn]}>{option.count}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Status({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  return (
    <View style={[styles.status, { backgroundColor: tints[tone] }]}>
      {icon ? <Icon name={icon} size={14} color={toneText[tone]} /> : null}
      <Text style={[styles.statusText, { color: toneText[tone] }]}>{label}</Text>
    </View>
  );
}

/** Three warm pairs, so a list of people is easier to tell apart. The same name always gets the same one. */
const AVATARS = [
  { fill: tints.brand, ink: colors.primary.saffron },
  { fill: tints.warning, ink: colors.gold.dark },
  { fill: '#EFE3DC', ink: colors.primary.maroon },
];
const avatarOf = (name: string) => AVATARS[Array.from(name).reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) || 0)) % 9973, 7) % AVATARS.length];

/** A person's initials, or a question mark figure when nobody has been chosen. */
export function Initials({ name, size = 44 }: { name?: string | null; size?: number }) {
  const look = name ? avatarOf(name) : { fill: tints.neutral, ink: colors.text.secondary };
  return (
    <View style={[styles.initials, { width: size, height: size, borderRadius: size / 2, backgroundColor: look.fill }]}>
      {name ? (
        <Text style={[styles.initialsText, { fontSize: size * 0.35, lineHeight: size * 0.58, color: look.ink }]} allowFontScaling={false}>
          {initialsOf(name)}
        </Text>
      ) : (
        <Icon name="account-question-outline" size={size * 0.5} color={look.ink} />
      )}
    </View>
  );
}

/** A small calendar leaf. The day is the thing people scan for. */
export function DateLeaf({ value, muted }: { value?: string | Date | null; muted?: boolean }) {
  const date = parseDate(value);
  return (
    <View style={[styles.leaf, muted && styles.leafMuted]}>
      <Text style={[styles.leafMonth, muted && styles.leafTextMuted]} allowFontScaling={false}>
        {date ? date.toLocaleString('en-IN', { month: 'short' }) : 'Date'}
      </Text>
      <Text style={[styles.leafDay, muted && styles.leafTextMuted]} allowFontScaling={false}>
        {date ? date.getDate() : '–'}
      </Text>
    </View>
  );
}

export interface RowProps {
  title: string;
  /** Up to two quiet lines under the title. */
  lines?: (string | null | undefined | false)[];
  image?: string | null;
  /** Shown when there is no image. */
  icon?: IconName;
  lead?: React.ReactNode;
  /** Short words at the end of the title line, such as when it came. */
  meta?: string;
  /** Makes `meta` as strong as the title, for amounts. */
  metaStrong?: boolean;
  status?: React.ReactNode;
  extra?: React.ReactNode;
  unread?: boolean;
  onPress?: () => void;
  hint?: string;
}

/** The one list row. Tap anywhere on it to open the item. */
export function Row({ title, lines, image, icon, lead, meta, metaStrong, status, extra, unread, onPress, hint }: RowProps) {
  const [broken, setBroken] = useState(false);
  const shown = (lines || []).filter(Boolean) as string[];
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {lead ||
        (image && !broken ? (
          <Image source={{ uri: image }} style={styles.thumb} onError={() => setBroken(true)} accessible={false} />
        ) : icon ? (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Icon name={icon} size={24} color={colors.primary.maroon} />
          </View>
        ) : null)}
      <View style={styles.rowBody}>
        <View style={styles.rowTitleLine}>
          {unread ? <View style={styles.dot} accessibilityLabel="New" /> : null}
          <Text style={[styles.rowTitle, unread && styles.rowTitleNew]} numberOfLines={3}>
            {title}
          </Text>
          {meta ? <Text style={metaStrong ? styles.metaStrong : styles.meta}>{meta}</Text> : null}
        </View>
        {shown.map((line, index) => (
          <Text key={index} style={styles.rowLine} numberOfLines={index === 0 ? 1 : 2}>
            {line}
          </Text>
        ))}
        {status ? <View style={styles.rowStatus}>{status}</View> : null}
        {extra}
      </View>
    </Pressable>
  );
}

// ─── States ──────────────────────────────────────────────────────────

export function Empty({ icon, title, text, action, onAction }: { icon: IconName; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={30} color={colors.primary.maroon} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
      {action && onAction ? <Button title={action} variant="secondary" onPress={onAction} style={styles.emptyAction} /> : null}
    </View>
  );
}

export function Skeleton({ rows = 5 }: { rows?: number }) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);
  return (
    <Animated.View style={[surface.card, { opacity: pulse }]} accessibilityLabel="Loading" accessibilityLiveRegion="polite">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.row, i > 0 && styles.rowDivided]}>
          <View style={[styles.boneLead, styles.bone]} />
          <View style={[styles.rowBody, { gap: 10 }]}>
            <View style={[styles.bone, { height: 16, width: '72%' }]} />
            <View style={[styles.bone, { height: 12, width: '48%' }]} />
          </View>
        </View>
      ))}
    </Animated.View>
  );
}

// ─── The list screen body ────────────────────────────────────────────

interface ListViewProps<T extends { _id: string }> {
  list: ListState<T>;
  /** Plural, lower case: "events". */
  what: string;
  renderRow: (item: T) => React.ReactElement;
  searchOf?: (item: T) => string;
  searchHint?: string;
  filters?: Filter<T>[];
  startFilter?: string;
  sort?: (a: T, b: T) => number;
  top?: React.ReactNode;
  title?: React.ReactNode;
  empty: { icon: IconName; title: string; text?: string; action?: string; onAction?: () => void };
  add?: { title: string; onPress: () => void } | null;
}

export function ListView<T extends { _id: string }>({ list, what, renderRow, searchOf, searchHint, filters, startFilter, sort, top, title, empty, add }: ListViewProps<T>) {
  const bottom = useBottomSpace();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(startFilter || filters?.[0]?.id || '');

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = useMemo(() => {
    if (!words.length || !searchOf) return list.items;
    return list.items.filter((item) => {
      const text = searchOf(item).toLowerCase();
      return words.every((word) => text.includes(word));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.items, query, searchOf]);

  const active = filters?.find((f) => f.id === filter);
  const shown = useMemo(() => {
    const rows = active ? found.filter(active.test) : [...found];
    return sort ? rows.sort(sort) : rows;
  }, [active, found, sort]);

  const ready = !list.loading && !list.error;
  return (
    <View style={styles.screen}>
      <PagedFlatList
        items={ready ? shown : []}
        pageSize={12}
        resetKey={`${filter}|${query}`}
        keyExtractor={(item) => item._id}
        renderRow={renderRow}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.page, paddingBottom: bottom + (add ? 72 : 0) }}
        refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} colors={[colors.primary.saffron]} tintColor={colors.primary.saffron} />}
        ListHeaderComponent={
          <View style={[styles.head, !title && styles.headPushed]}>
            {title}
            {top}
            {searchOf && list.items.length > 0 ? <SearchBar value={query} onChange={setQuery} placeholder={searchHint || `Search ${what}`} /> : null}
            {filters && list.items.length > 0 ? (
              <FilterChips options={filters.map((f) => ({ id: f.id, label: f.label, count: f.id === 'all' ? undefined : found.filter(f.test).length }))} value={filter} onChange={setFilter} />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          list.loading ? (
            <Skeleton />
          ) : list.error ? (
            <Empty icon="wifi-off" title={`Could not load ${what}`} text={list.error} action="Try again" onAction={list.reload} />
          ) : query ? (
            <Empty icon="magnify-close" title={`Nothing found for “${query.trim()}”`} text="Check the spelling or try fewer words." action="Clear search" onAction={() => setQuery('')} />
          ) : list.items.length ? (
            <Empty icon={empty.icon} title={`Nothing under ${active?.label || 'this filter'}`} />
          ) : (
            <Empty {...empty} />
          )
        }
      />
      {add ? <Fab title={add.title} onPress={add.onPress} /> : null}
    </View>
  );
}

export const surface = StyleSheet.create({
  card: { borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border.gold, backgroundColor: colors.background.warmWhite, overflow: 'hidden' },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  head: { gap: spacing.md, paddingBottom: spacing.md },
  headPushed: { paddingTop: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: TOUCH },
  title: { ...typography.hero, flex: 1, color: colors.text.primary },
  search: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.maroon,
    backgroundColor: colors.background.warmWhite,
  },
  searchInput: { flex: 1, minHeight: TOUCH, fontSize: 16, fontFamily: fonts.regular, color: colors.text.primary, paddingVertical: 0, paddingRight: spacing.md },
  clear: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: spacing.smd,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border.gold,
    backgroundColor: colors.background.warmWhite,
  },
  chipOn: { backgroundColor: tints.brand, borderColor: colors.primary.saffron },
  chipText: { ...typography.label, color: colors.text.secondary },
  chipCount: { ...typography.label, color: colors.text.secondary },
  chipTextOn: { color: colors.primary.saffron, fontFamily: fonts.semibold },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: 6 },
  statusText: { ...typography.micro },
  initials: { alignItems: 'center', justifyContent: 'center' },
  initialsText: { fontFamily: fonts.semibold },
  leaf: { width: 50, height: 56, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tints.brand },
  leafMuted: { backgroundColor: colors.background.sandstone },
  leafDay: { fontSize: 21, lineHeight: 28, fontFamily: fonts.semibold, color: colors.text.primary },
  leafMonth: { fontSize: 12.5, lineHeight: 17, fontFamily: fonts.semibold, color: colors.primary.saffron },
  leafTextMuted: { color: colors.text.secondary },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: spacing.md, paddingVertical: 14 },
  rowDivided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  rowPressed: { backgroundColor: colors.background.cream },
  thumb: { width: 60, height: 60, borderRadius: 10, backgroundColor: colors.background.sandstone },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1, gap: 1 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 8, backgroundColor: colors.primary.saffron },
  rowTitle: { ...typography.titleSm, flex: 1, color: colors.text.primary },
  rowTitleNew: { fontFamily: fonts.bold },
  meta: { ...typography.micro, lineHeight: 24, color: colors.text.secondary },
  metaStrong: { ...typography.titleSm, color: colors.text.primary },
  rowLine: { ...typography.bodySm, color: colors.text.secondary },
  rowStatus: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background.sandstone, marginBottom: spacing.md },
  emptyTitle: { ...typography.title, color: colors.text.primary, textAlign: 'center' },
  emptyText: { ...typography.body, color: colors.text.secondary, textAlign: 'center', marginTop: spacing.xs, maxWidth: 300 },
  emptyAction: { marginTop: 20, alignSelf: 'center' },
  bone: { backgroundColor: colors.background.sandstone, borderRadius: 6 },
  boneLead: { width: 50, height: 50, borderRadius: 10 },
});
