import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, LinkRow, PhotoPage, photos, PhotoStory, PhotoTile, PlainButton, PressScale, Section } from '../../components/common';
import LanguageDrawer from '../../components/LanguageDrawer';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { languageName } from '../../i18n/languages';
import { TAB_BAR_CLEARANCE, type ColorPalette } from '../../theme';
import { rupees } from '../donate/causes';
import { useRecord } from '../explore/DetailScreen';
import { nextRegistration, RegistrationCard, type Registration } from './MyRegistrationsScreen';

interface Summary { totals: { donationsCount: number; totalAmount: number; subscriptionCount: number } }

export function ProfileScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const navigation = useNavigation<any>();
  const { openDrawer } = useAppShell();
  const [languageVisible, setLanguageVisible] = useState(false);

  const giving = useRecord<Summary>(`/my-donations?lang=${encodeURIComponent(lang)}`, { keep: false });
  const registrations = useRecord<Registration[]>(`/scheduleRegistration?userId=${encodeURIComponent(user?._id ?? '')}`, { keep: false });
  const next = nextRegistration(Array.isArray(registrations.data) ? registrations.data : []);
  const totals = giving.data?.totals;
  const name = user?.name || t('profile.devoteeFallback');

  const confirmLogout = () =>
    Alert.alert(t('profile.logout'), t('profile.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('profile.logout'), style: 'destructive', onPress: () => { logout().catch((error) => console.error('Logout error:', error)); } },
    ]);

  const portrait = (
    <PressScale onPress={() => navigation.navigate('EditProfile')} accessibilityLabel={t('profile.editProfile')} style={styles.portraitSpot}>
      <View style={styles.portrait}>
        {user?.picture
          ? <Image source={{ uri: user.picture }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          : <AppText variant="display" color="#FFFFFF">{Array.from(name.trim())[0]?.toUpperCase() ?? 'ॐ'}</AppText>}
      </View>
    </PressScale>
  );

  return (
    <PhotoPage
      title={name}
      lead={[user?.email, user?.phone].filter(Boolean).join('  ·  ') || t('profile.appTagline')}
      photo={photos.diyas}
      tall={0.7}
      overPhoto={portrait}
      back={null}
      action={{ icon: 'menu', label: t('appDrawer.openMenu'), onPress: openDrawer }}
      refreshing={giving.refreshing || registrations.refreshing}
      onRefresh={() => { giving.refresh(); registrations.refresh(); }}
      clearance={TAB_BAR_CLEARANCE}
    >
      <View style={styles.tiles}>
        <PhotoTile
          style={styles.flex} ratio={0.92} photo={photos.thali}
          title={totals?.donationsCount ? rupees(totals.totalAmount) : t('profile.menu.donations.title')}
          detail={totals?.donationsCount ? t('donate.history.totalGiven') : t('profile.menu.donations.subtitle')}
          onPress={() => navigation.navigate('DonationHistory')}
        />
        <PhotoTile
          style={styles.flex} ratio={0.92} photo={photos.satsang}
          title={t('profile.menu.registrations.title')} detail={t('profile.menu.registrations.subtitle')}
          onPress={() => navigation.navigate('MyRegistrations')}
        />
      </View>

      {next ? (
        <Section title={t('schedule.upcoming')} action={t('home.seeAll')} onAction={() => navigation.navigate('MyRegistrations')}>
          <View style={styles.list}><RegistrationCard item={next} /></View>
        </Section>
      ) : null}

      <Section title={t('profile.settings')}>
        <View style={styles.list}>
          <LinkRow icon="account-edit-outline" title={t('profile.editProfile')} onPress={() => navigation.navigate('EditProfile')} />
          <LinkRow icon="translate" title={t('profile.language')} value={languageName(lang)} onPress={() => setLanguageVisible(true)} />
          <LinkRow icon="bell-outline" title={t('profile.notifications')} onPress={() => navigation.navigate('NotificationPreferences')} />
          <LinkRow icon="cog-outline" title={t('profile.settings')} detail={t('profile.menu.settings.subtitle')} onPress={() => navigation.navigate('Settings')} />
          <LinkRow icon="lock-reset" title={t('auth.resetPassword')} onPress={() => navigation.navigate('ForgotPassword')} last />
        </View>
      </Section>

      <PhotoStory photo={photos.diyaCircle} ratio={1.5} style={styles.story} title={t('appDrawer.items.chapters')} text={t('chapters.lead')} />
      <View style={styles.list}>
        <LinkRow icon="forum-outline" title={t('chapters.open')} onPress={() => navigation.navigate('Chapters')} />
        <LinkRow icon="hand-heart-outline" title={t('home.quickLinksItems.volunteer')} detail={t('appDrawer.details.volunteer')} onPress={() => navigation.navigate('VolunteerForm')} last />
      </View>

      <View style={styles.leave}>
        <PlainButton label={t('profile.logout')} icon="logout" onPress={confirmLogout} />
        <AppText variant="label" tone="muted" style={styles.version}>{`Swami Avdheshanand G  ${Constants.expoConfig?.version ?? ''}`}</AppText>
      </View>
      <LanguageDrawer visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </PhotoPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
    flex: { flex: 1 },
    portraitSpot: { position: 'absolute', left: 20, bottom: 34 },
    portrait: {
      width: 96, height: 96, borderRadius: 48, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      borderWidth: 3, borderColor: colors.surface.page, backgroundColor: colors.primary.brand,
    },
    tiles: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 24 },
    list: { paddingHorizontal: 20 },
    leave: { paddingHorizontal: 20, marginTop: 28, gap: 18 },
    version: { textAlign: 'center' },
  });
