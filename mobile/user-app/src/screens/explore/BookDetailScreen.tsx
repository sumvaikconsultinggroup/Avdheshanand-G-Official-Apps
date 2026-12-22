import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, Section } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { localized, sized } from '../home/useHomeData';
import { ActionButton, DetailScreen, Passage, shareText, useOpenLink, useRecord } from './DetailScreen';
import { BookCard, useTitle } from './LibraryCards';
import { Shelf } from './Shelf';
import type { LibraryItem } from './useLibrary';

type Book = LibraryItem & {
  purchaseUrl?: string; ISBN?: string; isbn?: string; pages?: number; language?: string; genre?: string;
};

export function BookDetailScreen() {
  const { bookId } = useRoute<any>().params as { bookId: string };
  const navigation = useNavigation<any>();
  const { width } = useWindowDimensions();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { data: book, status, retry } = useRecord<Book>(`/allbooks/${bookId}`);
  const { data: all } = useRecord<Book[]>('/allbooks');
  const openLink = useOpenLink();
  const title = useTitle();

  const name = book ? title(book) : '';
  const about = localized(book?.descriptionTranslations, book?.description, i18n.language || 'en');
  const author = book?.author ? t('details.book.by', { author: book.author }) : '';
  const facts = ([
    ['pages', book?.pages],
    ['language', book?.language],
    ['genre', book?.genre],
    ['isbn', book?.ISBN || book?.isbn],
  ] as const).filter(([, value]) => value);
  const others = (all ?? []).filter((item) => item._id !== bookId);
  const coverWidth = Math.min(width * 0.5, 220);
  const shelfBook = Math.min(width * 0.34, 150);

  return (
    <DetailScreen
      status={status}
      onRetry={retry}
      missingText={t('details.book.notFound')}
      title={name}
      onShare={() => shareText(name, author, book?.purchaseUrl)}
      hero={
        <View style={styles.stage}>
          <View style={[styles.cover, { width: coverWidth }]}>
            <Icon name="book-open-variant" size={40} color={colors.ink.muted} />
            {book?.coverImage ? (
              <Image source={{ uri: sized(book.coverImage, 640) }} placeholder={{ uri: sized(book.coverImage, 480) }} placeholderContentFit="cover" style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessible={false} />
            ) : null}
          </View>
        </View>
      }
      footer={
        <>
          {others.length > 0 ? (
            <Section title={t('details.book.moreBooks')}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} decelerationRate="fast" snapToInterval={shelfBook + 12}>
                {others.map((item) => (
                  <BookCard key={item._id} item={item} width={shelfBook} onPress={() => navigation.push('BookDetail', { bookId: item._id })} />
                ))}
              </ScrollView>
            </Section>
          ) : null}
          <View style={styles.notice}>
            <AppText variant="title">{t('details.book.purchaseNoticeTitle')}</AppText>
            <AppText tone="muted">{t('details.book.externalSellerNotice')}</AppText>
          </View>
          <Shelf kind="Videos" />
        </>
      }
    >
      <View style={styles.block}>
        {author ? <AppText tone="muted">{author}</AppText> : null}
        {book?.price !== undefined ? <AppText variant="heading" tone="accent" style={styles.price}>{`₹${book.price.toLocaleString('en-IN')}`}</AppText> : null}
        {book?.purchaseUrl
          ? <ActionButton icon="open-in-new" label={t('details.book.buyNow')} onPress={() => openLink(book.purchaseUrl)} />
          : <AppText tone="muted">{t('details.book.linkUnavailable')}</AppText>}
      </View>
      {about ? <Passage text={about} collapsed /> : null}
      {facts.length > 0 ? (
        <View style={styles.facts}>
          {facts.map(([key, value]) => (
            <View key={key} style={styles.fact} accessible>
              <AppText tone="muted">{t(`details.book.${key}`)}</AppText>
              <AppText variant="title" style={styles.factValue}>{String(value)}</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </DetailScreen>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    stage: { alignItems: 'center', paddingVertical: 28, backgroundColor: colors.surface.sunken },
    cover: {
      aspectRatio: 0.62, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      backgroundColor: colors.surface.card, elevation: 8,
      shadowColor: '#1A0A08', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 },
    },
    block: { paddingHorizontal: 20, marginTop: 4 },
    price: { marginTop: 10 },
    facts: { marginHorizontal: 20, marginTop: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line },
    fact: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 48, paddingVertical: 8,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    factValue: { flexShrink: 1, textAlign: 'right' },
    rail: { paddingHorizontal: 20, gap: 12 },
    notice: { marginHorizontal: 20, marginTop: 32, gap: 4 },
  });
