import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, useWindowDimensions, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, Breathe, ChosenFill, feelTick, LiveIcon, photos, PhotoStory, PressScale, Section, useWatch, WatchProvider } from '../../components/common';
import { fonts, TAB_BAR_CLEARANCE, type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useAppShell } from '../../context/AppShellContext';
import { ArticleLead, BookCard, ICONS, LibraryRow, PhotoGroup, VideoCard } from './LibraryCards';
import { KINDS, searchLibrary, useLibrary, type Kind, type LibraryItem } from './useLibrary';

type Filter = 'All' | Kind;
interface Row { key: string; node: React.ReactElement }

const FILTERS: Filter[] = ['All', ...KINDS];

const chunk = <T,>(items: T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));

export function ExploreScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const { openDrawer } = useAppShell();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { library, refreshing, refresh } = useLibrary(i18n.language || 'en');

  const [filter, setFilter] = useState<Filter>('All');
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;

  const watch = useWatch();
  const list = useRef<FlatList<Row>>(null);
  const chips = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const chipX = useRef<Partial<Record<Filter, number>>>({});
  const scrollY = useRef(0);
  const titleHeight = useRef(0);

  const labels: Record<Filter, string> = {
    All: t('explore.all'),
    Videos: t('explore.videos'),
    Books: t('explore.books'),
    Podcasts: t('explore.podcasts'),
    Articles: t('explore.articles'),
    Gallery: t('explore.gallery'),
  };

  /** New results start right under the pinned controls, never halfway down. */
  const settle = () => {
    if (scrollY.current > titleHeight.current) {
      list.current?.scrollToOffset({ offset: titleHeight.current, animated: false });
    }
  };
  const choose = (next: Filter) => {
    if (next !== filter) feelTick();
    setFilter(next);
    // Photos carry no words, so there is nothing for a search to match.
    if (next === 'Gallery') setQuery('');
    settle();
  };
  const search = (text: string) => {
    setQuery(text);
    if (filter === 'Gallery') setFilter('All');
    settle();
  };

  // Home links here with a category. Clear it once used, so the same link works twice.
  const requested = route.params?.category as Filter | undefined;
  useEffect(() => {
    if (!requested) return;
    if (FILTERS.includes(requested)) {
      setQuery('');
      setFilter(requested);
      list.current?.scrollToOffset({ offset: 0, animated: false });
    }
    navigation.setParams({ category: undefined });
  }, [requested, navigation]);

  useEffect(() => {
    chips.current?.scrollTo({ x: Math.max(0, (chipX.current[filter] ?? 0) - 60), animated: true });
  }, [filter]);

  const open = (kind: Kind, item: LibraryItem) => {
    if (kind === 'Videos') navigation.navigate('VideoSeries', { seriesId: item._id });
    else if (kind === 'Books') navigation.navigate('BookDetail', { bookId: item._id });
    else if (kind === 'Podcasts') navigation.navigate('PodcastDetail', { podcastId: item._id });
    else if (kind === 'Articles') navigation.navigate('ArticleDetail', { articleId: item._id });
    else navigation.navigate('GalleryFull', { imageId: item._id });
  };

  const message = (key: string, title: string, body?: string, retry?: boolean): Row => ({
    key,
    node: (
      <View style={styles.message}>
        <AppText variant="title" style={styles.centered}>{title}</AppText>
        {body ? <AppText tone="muted" style={styles.centered}>{body}</AppText> : null}
        {retry ? (
          <PressScale onPress={refresh} style={styles.retryWrap} innerStyle={styles.retry}>
            <AppText variant="title" color="#FFFFFF">{t('common.tryAgain')}</AppText>
          </PressScale>
        ) : null}
      </View>
    ),
  });
  const placeholder = (key: string): Row => ({
    key,
    node: (
      <View accessibilityLabel={t('common.loading')}>
        <Breathe style={styles.placeholder}>
          <View style={styles.placeholderImage} />
          <View style={styles.placeholderLine} />
        </Breathe>
      </View>
    ),
  });

  const nothingLoaded = KINDS.every((kind) => library[kind] === null);
  const railWidth = Math.min(width * 0.6, 260);
  const shelfBook = Math.min(width * 0.34, 150);
  const gridBook = (width - 40 - 16) / 2;

  const searchRows = (): Row[] => {
    const kinds = (filter === 'All' ? KINDS : [filter]).filter((kind) => kind !== 'Gallery');
    const found = searchLibrary(library, kinds, query);
    if (found.length > 0) {
      return found.map(({ kind, items }) => ({
        key: `found-${kind}`,
        node: (
          <Section title={labels[kind]}>
            {items.map((item, i) => <LibraryRow key={item._id} kind={kind} item={item} first={i === 0} onPress={() => open(kind, item)} />)}
          </Section>
        ),
      }));
    }
    if (kinds.some((kind) => library[kind] === undefined)) return [placeholder('searching')];
    return [message('none', t('explore.noResults'), t('explore.searchTryDifferent'))];
  };

  const kindRows = (kind: Kind): Row[] => {
    const items = library[kind];
    if (items === undefined) return [placeholder('p1'), placeholder('p2')];
    if (items === null) return [message('failed', t('explore.loadFailed'), undefined, true)];
    if (items.length === 0) return [message('empty', t('explore.noItemsTitle', { category: labels[kind] }), t('explore.checkBackLater'))];
    const go = (item: LibraryItem) => () => open(kind, item);

    if (kind === 'Videos') {
      return items.map((item) => ({ key: item._id, node: <View style={styles.video}><VideoCard item={item} onPress={go(item)} /></View> }));
    }
    if (kind === 'Books') {
      return [
        ...chunk(items, 2).map((pair) => ({
          key: pair[0]._id,
          node: <View style={styles.bookRow}>{pair.map((item) => <BookCard key={item._id} item={item} width={gridBook} onPress={go(item)} />)}</View>,
        })),
        { key: 'seller', node: <AppText tone="muted" style={styles.note}>{t('details.book.externalSellerNoticeShort')}</AppText> },
      ];
    }
    if (kind === 'Podcasts') {
      return items.map((item, i) => ({ key: item._id, node: <LibraryRow kind={kind} item={item} first={i === 0} onPress={go(item)} /> }));
    }
    if (kind === 'Articles') {
      return items.map((item, i) => ({
        key: item._id,
        node: i === 0
          ? <View style={styles.lead}><ArticleLead item={item} onPress={go(item)} /></View>
          : <LibraryRow kind={kind} item={item} onPress={go(item)} />,
      }));
    }
    return chunk(items, 3).map((group, i) => ({
      key: group[0]._id,
      node: <PhotoGroup items={group} flip={i % 2 === 1 && group.length === 3} onOpen={(item) => open(kind, item)} />,
    }));
  };

  const frontRows = (): Row[] => {
    if (nothingLoaded) return [message('failed', t('explore.loadFailed'), undefined, true)];
    const section = (kind: Kind, body: (items: LibraryItem[]) => React.ReactNode): Row[] => {
      const items = library[kind];
      if (!items?.length) return [];
      return [{
        key: kind,
        node: <Section title={labels[kind]} action={t('home.seeAll')} onAction={() => choose(kind)}>{body(items)}</Section>,
      }];
    };
    const sections: Record<Kind, Row[]> = {
      Videos: section('Videos', ([lead, ...rest]) => (
        <>
          <VideoCard item={lead} onPress={() => open('Videos', lead)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.rail, styles.underLead]} decelerationRate="fast" snapToInterval={railWidth + 12}>
            {rest.slice(0, 6).map((item) => <VideoCard key={item._id} item={item} width={railWidth} onPress={() => open('Videos', item)} />)}
          </ScrollView>
        </>
      )),
      Books: section('Books', (items) => (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} decelerationRate="fast" snapToInterval={shelfBook + 12}>
          {items.map((item) => <BookCard key={item._id} item={item} width={shelfBook} onPress={() => open('Books', item)} />)}
        </ScrollView>
      )),
      Podcasts: section('Podcasts', (items) => items.slice(0, 3).map((item, i) => (
        <LibraryRow key={item._id} kind="Podcasts" item={item} first={i === 0} onPress={() => open('Podcasts', item)} />
      ))),
      Articles: section('Articles', ([lead, ...rest]) => (
        <>
          <ArticleLead item={lead} onPress={() => open('Articles', lead)} />
          <View style={styles.underLead}>
            {rest.slice(0, 2).map((item) => <LibraryRow key={item._id} kind="Articles" item={item} onPress={() => open('Articles', item)} />)}
          </View>
        </>
      )),
      Gallery: section('Gallery', (items) => <PhotoGroup items={items.slice(0, 3)} onOpen={(item) => open('Gallery', item)} />),
    };
    // Paint top down: a section never appears above one already on screen and shifts it.
    const waiting = KINDS.findIndex((kind) => library[kind] === undefined);
    const ready = waiting < 0 ? KINDS : KINDS.slice(0, waiting);
    const close: Row = {
      key: 'close',
      node: <PhotoStory photo={photos.gita} ratio={1.5} style={styles.close} title={t('onboarding.slides.wisdomTitle')} text={t('onboarding.slides.wisdomDescription')} />,
    };
    return [...ready.flatMap((kind) => sections[kind]), waiting < 0 ? close : placeholder('more')];
  };

  const rows: Row[] = [
    {
      key: 'title',
      node: (
        <View style={styles.titleRow} onLayout={(e) => { titleHeight.current = e.nativeEvent.layout.height; }}>
          <AppText variant="display" accessibilityRole="header" style={styles.flex}>{t('explore.title')}</AppText>
          <Pressable
            onPress={openDrawer}
            accessibilityRole="button"
            accessibilityLabel={t('appDrawer.openMenu')}
            android_ripple={{ color: colors.surface.line, borderless: true, radius: 24 }}
            style={styles.menu}
          >
            <LiveIcon name="menu" size={24} color={colors.ink.accent} />
          </Pressable>
        </View>
      ),
    },
    {
      key: 'controls',
      node: (
        <View style={styles.controls}>
          <View style={styles.search}>
            <Icon name="magnify" size={22} color={colors.ink.muted} />
            <TextInput
              value={query}
              onChangeText={search}
              placeholder={t('explore.search')}
              placeholderTextColor={colors.ink.muted}
              accessibilityLabel={t('explore.search')}
              selectionColor={colors.ink.accent}
              returnKeyType="search"
              autoCorrect={false}
              style={styles.input}
            />
            {query ? (
              <Pressable onPress={() => search('')} accessibilityRole="button" accessibilityLabel={t('explore.clearSearch')} style={styles.clear}>
                <Icon name="close" size={20} color={colors.ink.muted} />
              </Pressable>
            ) : null}
          </View>
          <ScrollView
            ref={chips}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chips}
          >
            {FILTERS.map((key) => {
              const selected = key === filter;
              return (
                <View key={key} onLayout={(e) => { chipX.current[key] = e.nativeEvent.layout.x; }}>
                  <PressScale
                    onPress={() => choose(key)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    innerStyle={styles.chip}
                  >
                    <ChosenFill on={selected} />
                    {key === 'All' ? null : <LiveIcon active={selected} name={ICONS[key]} size={18} color={selected ? '#FFFFFF' : colors.ink.accent} />}
                    <AppText variant="title" color={selected ? '#FFFFFF' : colors.ink.strong}>{labels[key]}</AppText>
                  </PressScale>
                </View>
              );
            })}
          </ScrollView>
        </View>
      ),
    },
    ...(searching ? searchRows() : filter === 'All' ? frontRows() : kindRows(filter)),
  ];
  // Section headings carry their own top margin; the first one sits right under the controls.
  const underControls = searching || filter === 'All';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {focused ? <StatusBar style={isDark ? 'light' : 'dark'} /> : null}
      <WatchProvider watch={watch}>
      <FlatList
        ref={list}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={({ item, index }) => (index === 2 ? <View style={underControls && item.key !== 'more' ? styles.firstSection : styles.firstItem}>{item.node}</View> : item.node)}
        stickyHeaderIndices={[1]}
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; watch.look(); }}
        onContentSizeChange={watch.look}
        scrollEventThrottle={16}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor={colors.ink.accent}
          />
        }
      />
      </WatchProvider>
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    close: { marginTop: 36, paddingHorizontal: 20 },
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    content: { paddingBottom: TAB_BAR_CLEARANCE + 24 },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 10, paddingBottom: 4 },
    menu: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    controls: {
      paddingTop: 6, paddingBottom: 10, backgroundColor: colors.surface.page,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line,
    },
    search: {
      flexDirection: 'row', alignItems: 'center', minHeight: 50, marginHorizontal: 20, paddingLeft: 14, gap: 8,
      borderRadius: 25, borderWidth: 1, borderColor: colors.surface.line, backgroundColor: colors.surface.card,
    },
    input: { flex: 1, minHeight: 48, paddingVertical: 0, paddingRight: 14, fontFamily: fonts.sans, fontSize: 16, color: colors.ink.strong },
    clear: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    chips: { paddingHorizontal: 20, paddingTop: 10, gap: 8 },
    chip: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surface.sunken },
    rail: { paddingHorizontal: 20, gap: 12 },
    underLead: { marginTop: 18 },
    firstSection: { marginTop: -18 },
    firstItem: { marginTop: 18 },
    video: { marginBottom: 24 },
    lead: { marginBottom: 18 },
    bookRow: { flexDirection: 'row', gap: 16, paddingHorizontal: 20, marginBottom: 24 },
    note: { marginHorizontal: 20 },
    message: { alignItems: 'center', gap: 6, paddingHorizontal: 36, paddingTop: 48 },
    centered: { textAlign: 'center' },
    retryWrap: { marginTop: 12 },
    retry: { minHeight: 48, paddingHorizontal: 24, justifyContent: 'center', borderRadius: 24, backgroundColor: colors.primary.brand },
    placeholder: { marginHorizontal: 20, marginVertical: 12, gap: 12 },
    placeholderImage: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: colors.surface.sunken },
    placeholderLine: { width: '62%', height: 20, borderRadius: 10, backgroundColor: colors.surface.sunken },
  });
