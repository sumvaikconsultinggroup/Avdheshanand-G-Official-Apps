import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, LinkRow, PhotoPage, photos, PhotoStory, PhotoTile, Points, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { Shelf } from '../explore/Shelf';

export function MissionScreen() {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const teachings = [
    { key: 'one', photo: photos.himalaya, ratio: 1.3 },
    { key: 'two', photo: photos.lotus, ratio: 1.3 },
    { key: 'three', photo: photos.prasad, ratio: 1.3 },
  ];
  const work = [
    { key: 'one', photo: photos.satsang },
    { key: 'two', photo: photos.education },
    { key: 'three', photo: photos.harmonium },
    { key: 'four', photo: photos.planting },
  ];

  return (
    <PhotoPage title={t('missionScreen.title')} lead={t('missionScreen.subtitle')} photo={photos.chariot} tall={0.92}>
      <Section title={t('missionScreen.teachingsTitle')}>
        <View style={styles.stories}>
          {teachings.map(({ key, photo, ratio }, i) => (
            // The photos step from side to side, so the page reads as a walk rather than a list.
            <PhotoStory
              key={key} photo={photo} ratio={ratio}
              title={t(`missionScreen.teachings.${key}.title`)} text={t(`missionScreen.teachings.${key}.description`)}
              style={i % 2 ? styles.right : styles.left}
            />
          ))}
        </View>
      </Section>

      <View style={[styles.band, { backgroundColor: colors.primary.deepRed }]}>
        <AppText variant="heading" color="#FFFFFF" accessibilityRole="header">{t('missionScreen.presenceTitle')}</AppText>
        <Points onDark items={(['one', 'two', 'three'] as const).map((key) => t(`missionScreen.presence.${key}`))} />
      </View>

      <Section title={t('missionScreen.initiativesTitle')}>
        <View style={styles.pad}>
          {work.map(({ key, photo }, i) => <LinkRow key={key} photo={photo} title={t(`missionScreen.initiatives.${key}`)} last={i === work.length - 1} />)}
        </View>
      </Section>

      <PhotoStory photo={photos.banyan} ratio={1.5} style={styles.story} title={t('home.teachings.threeTitle')} text={t('home.teachings.threeBody')} />

      <Shelf kind="Videos" />
      <Shelf kind="Books" />

      <View style={styles.tiles}>
        <PhotoTile style={styles.flex} ratio={0.88} photo={photos.planting} title={t('home.quickLinksItems.volunteer')} detail={t('appDrawer.details.volunteer')} onPress={() => navigation.navigate('VolunteerForm')} />
        <PhotoTile style={styles.flex} ratio={0.88} photo={photos.aarti} title={t('tabs.donate')} detail={t('home.donationSpotlight')} onPress={() => navigation.navigate('Main', { screen: 'Donate' })} />
      </View>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  story: { marginTop: 36, paddingHorizontal: 20 },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  stories: { gap: 34 },
  left: { marginLeft: 20, marginRight: 52 },
  right: { marginLeft: 52, marginRight: 20 },
  band: { marginTop: 40, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 14, gap: 8 },
  tiles: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 32 },
});
