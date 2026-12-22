import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, LeanIn, PressScale } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { localeFor, localized, sized } from '../home/useHomeData';
import type { Kind, LibraryItem } from './useLibrary';

export const ICONS: Record<Kind, React.ComponentProps<typeof Icon>['name']> = {
  Videos: 'play-circle-outline',
  Books: 'book-open-variant',
  Podcasts: 'podcast',
  Articles: 'text-box-outline',
  Gallery: 'image-multiple-outline',
};

/** "02:44:44" -> "2:44:44" */
export const clock = (duration: string) => duration.replace(/^0(?=\d:)/, '');

export function useCardStyles() {
  const { colors } = useTheme();
  return useMemo(() => makeStyles(colors), [colors]);
}

export function useTitle() {
  const { i18n } = useTranslation();
  return (item: LibraryItem) => localized(item.titleTranslations, item.title, i18n.language || 'en');
}

function useMeta() {
  const { i18n } = useTranslation();
  return (kind: Kind, item: LibraryItem) => {
    if (kind === 'Books' && item.price !== undefined) return `₹${item.price.toLocaleString('en-IN')}`;
    if (kind === 'Articles' && item.publishedDate) {
      return new Date(item.publishedDate).toLocaleDateString(localeFor(i18n.language || 'en'), {
        day: 'numeric', month: 'short', year: 'numeric',
      });
    }
    return '';
  };
}

/** Cover art, with the type's icon standing in when a record has none. */
function Cover({ kind, uri, width, style, children }: {
  kind: Kind; uri?: string; width: number; style: StyleProp<ViewStyle>; children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useCardStyles();
  return (
    <View style={[styles.cover, style]}>
      <Icon name={ICONS[kind]} size={26} color={colors.ink.muted} />
      {uri ? <LeanIn><Image source={{ uri: sized(uri, width) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessible={false} /></LeanIn> : null}
      {children}
    </View>
  );
}

function Badge({ icon, text }: { icon: React.ComponentProps<typeof Icon>['name']; text: string }) {
  const styles = useCardStyles();
  return (
    <View style={styles.badge}>
      <Icon name={icon} size={15} color="#FFFFFF" />
      <AppText variant="label" color="#FFFFFF">{text}</AppText>
    </View>
  );
}

interface CardProps { item: LibraryItem; onPress: () => void }

/** 16:9 video cover. `width` makes it a rail card; without it the card fills the row. */
export function VideoCard({ item, onPress, width }: CardProps & { width?: number }) {
  const styles = useCardStyles();
  const title = useTitle()(item);
  return (
    <PressScale onPress={onPress} accessibilityLabel={title} style={width ? { width } : styles.full}>
      <Cover kind="Videos" uri={item.coverImage} width={width ? 640 : 1000} style={styles.video}>
        {item.videoCount ? <Badge icon="play" text={String(item.videoCount)} /> : null}
      </Cover>
      <AppText variant={width ? 'title' : 'heading'} numberOfLines={2} style={styles.caption}>{title}</AppText>
    </PressScale>
  );
}

export function BookCard({ item, onPress, width }: CardProps & { width: number }) {
  const styles = useCardStyles();
  const title = useTitle()(item);
  const price = useMeta()('Books', item);
  return (
    <PressScale onPress={onPress} accessibilityLabel={[title, price].filter(Boolean).join(', ')} style={{ width }}>
      <Cover kind="Books" uri={item.coverImage} width={480} style={styles.book} />
      <AppText variant="title" numberOfLines={2} style={styles.caption}>{title}</AppText>
      {price ? <AppText tone="muted">{price}</AppText> : null}
    </PressScale>
  );
}

/** Compact row for podcasts, articles and search results. */
export function LibraryRow({ kind, item, onPress, first, fullTitle }: CardProps & { kind: Kind; first?: boolean; fullTitle?: boolean }) {
  const styles = useCardStyles();
  const title = useTitle()(item);
  const meta = useMeta()(kind, item);
  return (
    <PressScale onPress={onPress} accessibilityLabel={[title, meta].filter(Boolean).join(', ')} innerStyle={[styles.row, first && styles.firstRow]}>
      <Cover kind={kind} uri={item.coverImage} width={400} style={kind === 'Books' ? styles.rowBook : styles.rowCover}>
        {item.duration ? <Badge icon="play" text={clock(item.duration)} /> : null}
      </Cover>
      <View style={styles.rowCopy}>
        <AppText variant="title" numberOfLines={fullTitle ? undefined : 3}>{title}</AppText>
        {meta ? <AppText tone="muted">{meta}</AppText> : null}
      </View>
    </PressScale>
  );
}

export function ArticleLead({ item, onPress }: CardProps) {
  const styles = useCardStyles();
  const { i18n } = useTranslation();
  const title = useTitle()(item);
  const summary = localized(item.descriptionTranslations, item.description, i18n.language || 'en');
  return (
    <PressScale onPress={onPress} accessibilityLabel={title} style={styles.full}>
      <Cover kind="Articles" uri={item.coverImage} width={1000} style={styles.article} />
      <AppText variant="heading" style={styles.caption}>{title}</AppText>
      {summary ? <AppText tone="muted" numberOfLines={2} style={styles.summary}>{summary}</AppText> : null}
    </PressScale>
  );
}

/** Up to three photos: one wide, two halves beneath it. `flip` puts the pair first. */
export function PhotoGroup({ items, onOpen, flip }: { items: LibraryItem[]; onOpen: (item: LibraryItem) => void; flip?: boolean }) {
  const styles = useCardStyles();
  const { t } = useTranslation();
  const photo = (item: LibraryItem, wide: boolean) => (
    <PressScale key={item._id} onPress={() => onOpen(item)} accessibilityLabel={t('explore.gallery')} style={wide ? styles.photoWide : styles.photoHalf}>
      <Cover kind="Gallery" uri={item.image} width={wide ? 1000 : 520} style={wide ? styles.wideFrame : styles.halfFrame} />
    </PressScale>
  );
  const lead = photo(items[0], true);
  const pair = items.slice(1).map((item) => photo(item, items.length === 2));
  return <View style={styles.photos}>{flip ? [...pair, lead] : [lead, ...pair]}</View>;
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    full: { marginHorizontal: 20 },
    cover: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.sunken },
    video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16 },
    article: { width: '100%', aspectRatio: 1.9, borderRadius: 16 },
    book: { width: '100%', aspectRatio: 0.62, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.surface.line },
    caption: { marginTop: 10 },
    summary: { marginTop: 2 },
    badge: {
      position: 'absolute', right: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 3,
      paddingLeft: 5, paddingRight: 8, paddingVertical: 2, borderRadius: 12, backgroundColor: 'rgba(26,10,8,0.82)',
    },
    row: {
      flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    firstRow: { borderTopWidth: 0, paddingTop: 4 },
    rowCover: { width: 132, aspectRatio: 16 / 9, borderRadius: 12 },
    rowBook: { width: 60, aspectRatio: 0.62, borderRadius: 6 },
    rowCopy: { flex: 1, gap: 2 },
    photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, marginBottom: 8 },
    photoWide: { width: '100%' },
    photoHalf: { flexGrow: 1, flexBasis: '45%' },
    wideFrame: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16 },
    halfFrame: { width: '100%', aspectRatio: 1.25, borderRadius: 16 },
  });
