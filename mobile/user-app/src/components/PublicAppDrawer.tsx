import React, { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import LanguageDrawer from './LanguageDrawer';
import { LinkRow, PhotoPage, photos, PhotoTile, RoundActions, Section } from './common';
import { languageName } from '../i18n/languages';
import { useAuth } from '../context/AuthContext';

/** The whole app on one page: today, the main pages, the wider path, then settings. */
export default function PublicAppDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [languageVisible, setLanguageVisible] = useState(false);

  const open = (name: string, params?: object) => {
    onClose();
    navigation.navigate(name, params);
  };
  const openTab = (screen: string) => open('Main', { screen });

  const tabs = [
    { icon: 'home-variant', label: t('tabs.home'), onPress: () => openTab('Home') },
    { icon: 'compass', label: t('tabs.explore'), onPress: () => openTab('Explore') },
    { icon: 'calendar', label: t('tabs.schedule'), onPress: () => openTab('Schedule') },
    { icon: 'hand-heart', label: t('tabs.donate'), onPress: () => openTab('Donate') },
  ] as const;

  const path = [
    { photo: photos.swamiji, focus: 'top' as const, title: t('appDrawer.items.aboutSwami'), detail: t('home.pathways.aboutSubtitle'), onPress: () => open('AboutSwami') },
    { photo: photos.chariot, title: t('appDrawer.items.missionTeachings'), detail: t('home.pathways.missionSubtitle'), onPress: () => open('Mission') },
    { photo: photos.yajna, title: t('appDrawer.items.mantraDiksha'), detail: t('home.pathways.dikshaSubtitle'), onPress: () => open('MantraDiksha') },
    { photo: photos.valley, title: t('appDrawer.items.ashramStay'), detail: t('appDrawer.details.stay'), onPress: () => open('Rooms') },
    { photo: photos.diyas, title: t('appDrawer.items.chapters'), detail: t('appDrawer.details.chapters'), onPress: () => open('Chapters') },
    {
      photo: photos.marigolds, title: t('appDrawer.items.writeToSwami'), detail: t('home.pathways.writeSubtitle'),
      onPress: () => open('ContactForm', {
        prefillSubject: 'Message for Swami Ji',
        titleOverride: t('appDrawer.items.writeToSwami'),
        introTitleOverride: t('contact.writeToSwamiTitle'),
        introTextOverride: t('contact.writeToSwamiSubtitle'),
        messagePlaceholder: t('contact.placeholders.writeToSwami'),
      }),
    },
    { photo: photos.planting, title: t('home.quickLinksItems.volunteer'), detail: t('appDrawer.details.volunteer'), onPress: () => open('VolunteerForm') },
  ];

  return (
    <>
      <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
        <PhotoPage title={t('appDrawer.eyebrow')} lead={t('auth.spiritualGreeting')} photo={photos.swamiji} focus="top" tall={0.86} back="close" onBack={onClose}>
          <RoundActions items={[...tabs]} />

          <View style={styles.today}>
            <PhotoTile style={styles.flex} ratio={0.92} photo={photos.dawn} title={t('panchang.title')} detail={t('panchang.todaySubtitle')} onPress={() => open('Panchang')} />
            <PhotoTile style={styles.flex} ratio={0.92} photo={photos.harmonium} title={t('appDrawer.items.liveSatsang')} detail={t('live.upcomingStreams')} onPress={() => open('LiveStream')} />
          </View>

          <Section title={t('home.pathways.title')}>
            <View style={styles.list}>
              {path.map((item, i) => <LinkRow key={item.title} {...item} last={i === path.length - 1} />)}
            </View>
          </Section>

          <Section title={t('profile.settings')}>
            <View style={styles.list}>
              <LinkRow icon="account-circle-outline" title={t('tabs.profile')} detail={user?.name || t('profile.loginPrompt')} onPress={() => openTab('Profile')} />
              <LinkRow icon="translate" title={t('profile.language')} value={languageName(i18n.language || 'en')} onPress={() => setLanguageVisible(true)} />
              <LinkRow icon="theme-light-dark" title={t('settings.theme.title')} detail={t('settings.theme.subtitle')} onPress={() => open('Settings')} />
              <LinkRow icon="bell-outline" title={t('profile.notifications')} onPress={() => open('NotificationPreferences')} />
              <LinkRow icon="shield-check-outline" title={t('appDrawer.items.privacy')} onPress={() => open('PrivacyPolicy')} />
              <LinkRow icon="scale-balance" title={t('appDrawer.items.terms')} onPress={() => open('TermsOfService')} last />
            </View>
          </Section>
        </PhotoPage>
      </Modal>
      <LanguageDrawer visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  today: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 24 },
  list: { paddingHorizontal: 20 },
});
