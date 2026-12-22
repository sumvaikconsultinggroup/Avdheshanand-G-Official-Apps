import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LinkRow, PhotoPage, photos, PhotoStory, PhotoTile, PlainButton, Section } from '../../components/common';
import LanguageDrawer from '../../components/LanguageDrawer';
import { useAppShell } from '../../context/AppShellContext';
import { languageName } from '../../i18n/languages';
import { TAB_BAR_CLEARANCE } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';

/** The Profile tab for a guest: what an account is for, and everything that works without one. */
export function ProfileLoginPrompt({ navigation }: any) {
  const { openDrawer } = useAppShell();
  const { t, i18n } = useTranslation();
  const [languageVisible, setLanguageVisible] = useState(false);

  const reasons = [
    { photo: photos.satsang, title: t('profileLogin.benefits.registerEvents') },
    { photo: photos.thali, title: t('profileLogin.benefits.trackContributions') },
    { photo: photos.bell, title: t('profileLogin.benefits.personalizedNotifications') },
  ];

  return (
    <PhotoPage
      title={t('profileLogin.title')}
      lead={t('profileLogin.subtitle')}
      photo={photos.lotusWater}
      focus="bottom"
      tall={0.8}
      back={null}
      action={{ icon: 'menu', label: t('appDrawer.openMenu'), onPress: openDrawer }}
      clearance={TAB_BAR_CLEARANCE}
    >
      <View style={styles.actions}>
        <ActionButton label={t('auth.signIn')} onPress={() => navigation.navigate('Login')} />
        <PlainButton label={t('auth.createAccount')} onPress={() => navigation.navigate('Register')} style={styles.second} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.reasons}>
        {reasons.map((item) => <PhotoTile key={item.title} {...item} ratio={0.86} style={styles.reason} />)}
      </ScrollView>

      <Section title={t('auth.browseWithoutSignIn')}>
        <View style={styles.list}>
          <LinkRow photo={photos.dawn} title={t('panchang.title')} detail={t('panchang.todaySubtitle')} onPress={() => navigation.navigate('Panchang')} />
          <LinkRow photo={photos.himalaya} title={t('appDrawer.items.missionTeachings')} detail={t('home.pathways.missionSubtitle')} onPress={() => navigation.navigate('Mission')} />
          <LinkRow photo={photos.harmonium} title={t('appDrawer.items.liveSatsang')} detail={t('live.upcomingStreams')} onPress={() => navigation.navigate('LiveStream')} last />
        </View>
      </Section>

      <Section title={t('profile.settings')}>
        <View style={styles.list}>
          <LinkRow icon="translate" title={t('profile.language')} value={languageName(i18n.language || 'en')} onPress={() => setLanguageVisible(true)} />
          <LinkRow icon="theme-light-dark" title={t('settings.theme.title')} detail={t('settings.theme.subtitle')} onPress={() => navigation.navigate('Settings')} last />
        </View>
      </Section>
      <PhotoStory photo={photos.diyaCircle} ratio={1.5} style={styles.story} title={t('appDrawer.items.chapters')} text={t('chapters.lead')} />
      <View style={styles.list}>
        <LinkRow icon="forum-outline" title={t('chapters.wayTitle')} onPress={() => navigation.navigate('Chapters')} last />
      </View>
      <LanguageDrawer visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  story: { marginTop: 36, paddingHorizontal: 20 },
  actions: { paddingHorizontal: 20 },
  second: { marginTop: 12 },
  reasons: { paddingHorizontal: 20, gap: 12, paddingTop: 28 },
  reason: { width: 206 },
  list: { paddingHorizontal: 20 },
});
