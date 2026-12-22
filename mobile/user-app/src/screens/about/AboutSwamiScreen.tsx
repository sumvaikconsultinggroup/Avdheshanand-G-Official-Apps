import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { AppText, PhotoPage, photos, PhotoStory, PhotoTile, Points, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { type ColorPalette } from '../../theme';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { PhotoGroup } from '../explore/LibraryCards';
import { Shelf } from '../explore/Shelf';
import type { LibraryItem } from '../explore/useLibrary';

export function AboutSwamiScreen({ navigation }: any) {
  const { width, fontScale } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t } = useTranslation();
  const { data: gallery } = useRecord<LibraryItem[]>('/glimpse');
  const glimpses = (Array.isArray(gallery) ? gallery : []).filter((item) => item.image).slice(0, 3);

  const journey = [
    { key: 'early', photo: photos.dawn },
    { key: 'himalaya', photo: photos.himalaya },
    { key: 'lineage', photo: photos.yajna },
    { key: 'global', photo: photos.gathering },
  ];
  const thoughts = [
    { photo: photos.lotusWater, text: t('aboutSwami.thoughts.one') },
    { photo: photos.valley, text: t('aboutSwami.thoughts.two') },
    { photo: photos.diyaHands, text: t('aboutSwami.thoughts.three') },
  ];

  return (
    <PhotoPage title={t('aboutSwami.title')} lead={t('aboutSwami.subtitle')} photo={photos.swamiji} focus="top" tall={0.98}>
      <View style={styles.opening}>
        <AppText variant="heading" tone="accent">{t('aboutSwami.heroTitle')}</AppText>
        <AppText variant="reading">{t('aboutSwami.heroText')}</AppText>
      </View>

      <Section title={t('aboutSwami.biographyTitle')}>
        <View style={styles.journey}>
          <View style={styles.thread} />
          {journey.map(({ key, photo }) => (
            <View key={key} style={styles.stop}>
              <View style={styles.bead} />
              <PhotoStory photo={photo} title={t(`aboutSwami.milestones.${key}.title`)} text={t(`aboutSwami.milestones.${key}.description`)} ratio={1.7} />
            </View>
          ))}
        </View>
      </Section>

      <View style={styles.band}>
        <AppText variant="heading" color="#FFFFFF" accessibilityRole="header">{t('aboutSwami.recognitionsTitle')}</AppText>
        <Points onDark items={(['one', 'two', 'three', 'four'] as const).map((key) => t(`aboutSwami.recognitions.${key}`))} />
      </View>

      <Section title={t('aboutSwami.thoughtsTitle')}>
        <AppText tone="muted" style={styles.hint}>{t('aboutSwami.thoughtsSubtitle')}</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thoughts}>
          {thoughts.map((item) => (
            <View key={item.text} style={[styles.thought, { width: Math.min(width - 72, 320), minHeight: 300 * Math.max(1, fontScale) }]}>
              <Image source={item.photo} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
              <LinearGradient colors={['rgba(30,8,6,0.05)', 'rgba(30,8,6,0.78)', 'rgba(30,8,6,0.92)']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
              <AppText variant="heading" color="#FFFFFF">{item.text}</AppText>
            </View>
          ))}
        </ScrollView>
      </Section>

      <Shelf kind="Videos" />
      <Shelf kind="Books" />

      {glimpses.length > 0 ? (
        <Section title={t('explore.gallery')} action={t('home.seeAll')} onAction={() => navigation.navigate('Main', { screen: 'Explore', params: { category: 'Gallery' } })}>
          <PhotoGroup items={glimpses} onOpen={(item) => navigation.navigate('GalleryFull', { imageId: item._id })} />
        </Section>
      ) : null}

      <View style={styles.close}>
        <PhotoTile ratio={1.7} photo={photos.chariot} title={t('appDrawer.items.missionTeachings')} detail={t('home.pathways.missionSubtitle')} icon="arrow-right" onPress={() => navigation.navigate('Mission')} />
        <ActionButton
          label={t('aboutSwami.cta')}
          icon="email-outline"
          onPress={() => navigation.navigate('ContactForm', {
            prefillSubject: 'Message for Swami Ji',
            titleOverride: t('appDrawer.items.writeToSwami'),
            introTitleOverride: t('contact.writeToSwamiTitle'),
            introTextOverride: t('contact.writeToSwamiSubtitle'),
            messagePlaceholder: t('contact.placeholders.writeToSwami'),
          })}
        />
      </View>
    </PhotoPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    opening: { paddingHorizontal: 20, marginTop: 24, gap: 10 },
    journey: { paddingLeft: 44, paddingRight: 20, gap: 30 },
    thread: { position: 'absolute', left: 25, top: 10, bottom: 40, width: 2, backgroundColor: colors.surface.line },
    stop: {},
    bead: { position: 'absolute', left: -25, top: 8, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.gold.main, borderWidth: 3, borderColor: colors.surface.page },
    band: { marginTop: 40, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 14, backgroundColor: colors.primary.deepRed, gap: 8 },
    hint: { paddingHorizontal: 20, marginTop: -8, marginBottom: 14 },
    thoughts: { paddingHorizontal: 20, gap: 14 },
    thought: { borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end', padding: 20 },
    close: { paddingHorizontal: 20, marginTop: 32 },
  });
