import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { AppText, Choices, FormSwitch, LiveIcon, PhotoPage, photos, PhotoStory, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { APP_LANGUAGES } from '../../i18n/languages';
import { ensureBrahmaMuhurtaReminder, registerForPushNotifications, syncBrahmaMuhurtaReminder, syncPushTokenToServer } from '../../services/notifications';
import { ActionButton } from '../explore/DetailScreen';

const STORAGE_KEY_NOTIF = '@panchang_notification_prefs';
const STORAGE_KEY_PUSH_TOKEN = '@push_notification_token';

interface NotificationPrefs {
  dailyPanchang: boolean;
  festivalAlerts: boolean;
  brahmaMuhurtaAlert: boolean;
  language: string;
}

// Alerts can also come in Sanskrit, which the app itself does not speak, and not yet in Assamese.
const ALERT_LANGUAGES: Record<string, string> = Object.fromEntries([
  ...APP_LANGUAGES.filter(({ code }) => code !== 'as').map(({ code, native }) => [code, native]),
  ['sa', 'संस्कृतम्'],
]);

export default function NotificationPreferencesScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();

  const [prefs, setPrefs] = useState<NotificationPrefs>({
    dailyPanchang: true,
    festivalAlerts: true,
    brahmaMuhurtaAlert: true,
    language: 'hi',
  });
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadPrefs(); }, []);

  const loadPrefs = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY_NOTIF);
      if (stored) setPrefs(JSON.parse(stored));
      const token = await AsyncStorage.getItem(STORAGE_KEY_PUSH_TOKEN);
      setPushToken(token);
    } catch {}
  };

  const savePrefs = async (updated: NotificationPrefs) => {
    setPrefs(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_NOTIF, JSON.stringify(updated));
      if (pushToken) syncPushTokenToServer(pushToken);
    } catch {}
  };

  const handleEnableNotifications = async () => {
    setSaving(true);
    try {
      const token = await registerForPushNotifications();
      if (token) {
        setPushToken(token);
        await AsyncStorage.setItem(STORAGE_KEY_PUSH_TOKEN, token);
        await syncPushTokenToServer(token);
        await ensureBrahmaMuhurtaReminder();
        Alert.alert(t('panchangNotifications.enabledTitle'), t('panchangNotifications.enabledMessage'));
      } else {
        Alert.alert(t('panchangNotifications.permissionDeniedTitle'), t('panchangNotifications.permissionDeniedMessage'));
      }
    } catch {
      Alert.alert(t('common.error'), t('panchangNotifications.enableFailedMessage'));
    } finally {
      setSaving(false);
    }
  };

  const togglePref = (key: keyof NotificationPrefs) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    savePrefs(updated);
    if (key === 'brahmaMuhurtaAlert') {
      syncBrahmaMuhurtaReminder(Boolean(updated.brahmaMuhurtaAlert));
    }
  };

  return (
    <PhotoPage title={t('panchangNotifications.heroTitle')} lead={t('panchangNotifications.heroSubtitle')} photo={photos.bell}>
      <View style={styles.pad}>
        {pushToken ? (
          <View style={styles.enabled}>
            <LiveIcon name="check-circle" size={24} color={colors.ink.accent} />
            <AppText variant="title" style={styles.flex}>{t('panchangNotifications.enabledBadge')}</AppText>
          </View>
        ) : <ActionButton label={t('panchangNotifications.enableButton')} icon="bell-plus" onPress={handleEnableNotifications} busy={saving} />}
      </View>

      <Section title={t('panchangNotifications.notificationTypes')}>
        <View style={styles.pad}>
          <FormSwitch label={t('panchangNotifications.dailyPanchangLabel')} hint={t('panchangNotifications.dailyPanchangDescription')} value={prefs.dailyPanchang} onChange={() => togglePref('dailyPanchang')} />
          <FormSwitch label={t('panchangNotifications.festivalAlertsLabel')} hint={t('panchangNotifications.festivalAlertsDescription')} value={prefs.festivalAlerts} onChange={() => togglePref('festivalAlerts')} />
          <FormSwitch label={t('panchangNotifications.brahmaMuhurtaLabel')} hint={t('panchangNotifications.brahmaMuhurtaDescription')} value={prefs.brahmaMuhurtaAlert} onChange={() => togglePref('brahmaMuhurtaAlert')} />
        </View>
      </Section>

      <PhotoStory photo={photos.bellsDawn} ratio={1.5} style={styles.story} title={t('panchangNotifications.brahmaMuhurtaLabel')} text={t('more.brahma')} />

      <Section title={t('panchangNotifications.notificationLanguage')}>
        <View style={styles.pad}>
          <AppText tone="muted" style={styles.hint}>{t('panchangNotifications.notificationLanguageSubtitle')}</AppText>
          <Choices options={ALERT_LANGUAGES} value={prefs.language} onChange={(language) => savePrefs({ ...prefs, language })} />
          <AppText tone="muted" style={styles.note}>{t('panchangNotifications.footerNote')}</AppText>
        </View>
      </Section>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  story: { marginTop: 36, paddingHorizontal: 20 },
  flex: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  enabled: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  hint: { marginTop: -8, marginBottom: 14 },
  note: { marginTop: 20 },
});
