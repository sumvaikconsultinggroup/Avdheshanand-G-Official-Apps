import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, FlatList, Linking, Pressable, RefreshControl, Share, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, Breathe, LeanIn, LiveIcon, PressScale, RiseIn, useWatch, WatchProvider } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { recall, remember } from '../../services/recordCache';
import { sized } from '../home/useHomeData';

type IconName = React.ComponentProps<typeof Icon>['name'];
type Status = 'loading' | 'ready' | 'missing' | 'failed';

/** One record (or list) from the API, telling "not there" apart from "could not load".
 *  Anything a list screen already fetched shows at once and refreshes behind it.
 *  Pass `keep: false` for one person's own records, so the next person to sign in never sees them. */
export function useRecord<T>(path: string, { keep = true } = {}) {
  const { i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const known = useCallback((): { status: Status; data?: T } => {
    const data = keep ? recall<T>(path, lang) : undefined;
    return data ? { status: 'ready', data } : { status: 'loading' };
  }, [path, lang, keep]);
  const [state, setState] = useState(known);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    const next = await api
      .get(path, { params: { lang } })
      .then((res) => (res.data ? { status: 'ready' as const, data: res.data as T } : { status: 'missing' as const }))
      .catch((error) => ({ status: error?.response?.status === 404 ? ('missing' as const) : ('failed' as const) }));
    if (request !== latest.current) return;
    if (next.status === 'ready' && keep) remember(path, lang, next.data);
    // A failed refresh keeps what is already on screen.
    setState((prev) => (next.status === 'failed' && prev.data ? prev : next));
  }, [path, lang, keep]);

  useEffect(() => {
    setState(known());
    load();
    return () => { latest.current += 1; };
  }, [load, known]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    load();
  }, [load]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { ...state, retry, refresh, refreshing };
}

export function useOpenLink() {
  const { t } = useTranslation();
  return (url?: string) => {
    const failed = () => Alert.alert(t('details.linkFailed'));
    if (!url || !/^https?:\/\//i.test(url)) return failed();
    Linking.openURL(url).catch(failed);
  };
}

export const shareText = (...parts: (string | undefined)[]) => {
  Share.share({ message: parts.filter(Boolean).join('\n\n') }).catch(() => {});
};

interface DetailScreenProps<T> {
  status: Status;
  onRetry: () => void;
  /** Shown when the record no longer exists. */
  missingText: string;
  title: string;
  onShare?: () => void;
  hero?: React.ReactNode;
  /** Everything between the title and the list. */
  children?: React.ReactNode;
  items?: T[];
  itemKey?: (item: T, index: number) => string;
  renderItem?: (item: T, index: number) => React.ReactElement;
  footer?: React.ReactElement;
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** The frame every detail page shares: a pinned bar, a picture, a title, then the page's own content. */
export function DetailScreen<T>({
  status, onRetry, missingText, title, onShare, hero, children, items, itemKey, renderItem, footer, refreshing, onRefresh,
}: DetailScreenProps<T>) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const watch = useWatch();

  // The bar takes over the title once the large one has scrolled away.
  const titleBottom = useRef(Number.MAX_SAFE_INTEGER);
  const [passed, setPassed] = useState(false);
  const reveal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(reveal, { toValue: passed ? 1 : 0, duration: 160, useNativeDriver: true }).start();
  }, [passed, reveal]);

  const body = () => {
    if (status === 'loading') {
      return (
        <View accessibilityLabel={t('common.loading')}><Breathe>
          <View style={styles.blankHero} />
          <View style={[styles.blankLine, { width: '78%', height: 26 }]} />
          <View style={[styles.blankLine, { width: '45%' }]} />
          <View style={[styles.blankLine, { width: '88%', marginTop: 30 }]} />
          <View style={[styles.blankLine, { width: '82%' }]} />
        </Breathe></View>
      );
    }
    if (status !== 'ready') {
      const failed = status === 'failed';
      return (
        <View style={styles.message}>
          <AppText variant="title" style={styles.centered}>{failed ? t('explore.loadFailed') : missingText}</AppText>
          <ActionButton
            label={failed ? t('common.tryAgain') : t('common.goBack')}
            onPress={failed ? onRetry : () => navigation.goBack()}
          />
        </View>
      );
    }
    return (
      <FlatList
        data={items ?? []}
        keyExtractor={(item, index) => itemKey?.(item, index) ?? String(index)}
        renderItem={({ item, index }) => renderItem?.(item, index) ?? null}
        ListHeaderComponent={
          <View>
            {hero}
            <View onLayout={(e) => { titleBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; }} style={styles.title}>
              <RiseIn><AppText variant="heading" accessibilityRole="header">{title}</AppText></RiseIn>
            </View>
            {children}
          </View>
        }
        ListFooterComponent={footer}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => { setPassed(e.nativeEvent.contentOffset.y > titleBottom.current - 8); watch.look(); }}
        onContentSizeChange={watch.look}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        refreshControl={onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor={colors.ink.accent}
          />
        ) : undefined}
      />
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {focused ? <StatusBar style={isDark ? 'light' : 'dark'} /> : null}
      <View style={[styles.bar, passed && { borderBottomColor: colors.surface.line }]}>
        <BarButton icon="arrow-left" label={t('common.goBack')} onPress={() => navigation.goBack()} />
        <Animated.View
          style={[styles.barTitle, { opacity: reveal }]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <AppText variant="title" numberOfLines={1}>{title}</AppText>
        </Animated.View>
        {onShare && status === 'ready' ? <BarButton icon="share-variant" label={t('home.share')} onPress={onShare} /> : <View style={styles.barButton} />}
      </View>
      <WatchProvider watch={watch}>{body()}</WatchProvider>
    </View>
  );
}

function BarButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} accessibilityLabel={label} innerStyle={base.barButton}>
      <LiveIcon name={icon} size={24} color={colors.ink.accent} />
    </PressScale>
  );
}

/** The one thing a page asks you to do. */
export function ActionButton({ label, icon, onPress, busy }: { label: string; icon?: IconName; onPress: () => void; busy?: boolean }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} disabled={busy} accessibilityState={{ busy: !!busy }} accessibilityLabel={label} style={base.actionWrap} innerStyle={[base.action, { backgroundColor: colors.primary.brand }]}>
      {busy ? <ActivityIndicator color="#FFFFFF" /> : icon ? <LiveIcon name={icon} size={22} color="#FFFFFF" /> : null}
      <AppText variant="title" color="#FFFFFF" style={base.actionLabel}>{`${label} `}</AppText>
    </PressScale>
  );
}

/** Edge-to-edge picture. With `onPlay` the whole picture is the play button. */
export function Hero({ uri, onPlay, playLabel, aspectRatio = 16 / 9 }: { uri?: string; onPlay?: () => void; playLabel?: string; aspectRatio?: number }) {
  const { colors } = useTheme();
  if (!uri && !onPlay) return null;
  const picture = (
    <View style={[base.hero, { aspectRatio, backgroundColor: colors.surface.sunken }]}>
      {uri ? <LeanIn><Image source={{ uri: sized(uri, 1000) }} placeholder={{ uri: sized(uri, 400) }} placeholderContentFit="cover" style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessible={false} /></LeanIn> : null}
      {onPlay ? (
        <View style={[base.play, { backgroundColor: colors.primary.brand }]}>
          <LiveIcon name="play" size={30} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
  return onPlay ? <PressScale onPress={onPlay} accessibilityLabel={playLabel}>{picture}</PressScale> : picture;
}

/** Long text at reading size. `collapsed` starts it as a few lines with a "Read More". */
export function Passage({ text, collapsed }: { text: string; collapsed?: boolean }) {
  const { t } = useTranslation();
  const paragraphs = useMemo(() => text.split(/\r?\n+/).map((part) => part.trim()).filter(Boolean), [text]);
  const foldable = !!collapsed && text.length > 260;
  const [open, setOpen] = useState(false);
  return (
    <View style={base.passage}>
      {foldable && !open
        ? <AppText variant="reading" numberOfLines={5}>{paragraphs.join(' ')}</AppText>
        : paragraphs.map((part, i) => <AppText key={i} variant="reading">{part}</AppText>)}
      {foldable ? (
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={base.more}>
          <AppText variant="title" tone="accent">{open ? t('common.showLess') : t('common.readMore')}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const base = StyleSheet.create({
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  actionWrap: { marginTop: 18, alignSelf: 'stretch' },
  action: {
    minHeight: 52, paddingHorizontal: 24, paddingVertical: 10, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 26,
  },
  actionLabel: { flexShrink: 1, textAlign: 'center' },
  hero: { width: '100%', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: {
    // In the corner, so it never sits on a face.
    position: 'absolute', right: 16, bottom: 16, width: 60, height: 60, borderRadius: 30,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF',
  },
  passage: { paddingHorizontal: 20, marginTop: 20, gap: 14 },
  more: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 16, marginTop: -8 },
});

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    bar: {
      flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 6,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.page,
    },
    barButton: { width: 48, height: 48 },
    barTitle: { flex: 1, paddingHorizontal: 6 },
    title: { paddingHorizontal: 20, paddingTop: 20 },
    message: { paddingHorizontal: 36, paddingTop: 72, gap: 6 },
    centered: { textAlign: 'center' },
    blankHero: { width: '100%', aspectRatio: 16 / 9, marginBottom: 10, backgroundColor: colors.surface.sunken },
    blankLine: { height: 16, marginTop: 12, marginHorizontal: 20, borderRadius: 8, backgroundColor: colors.surface.sunken },
  });
