import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, feelDone, LinkRow, LiveIcon, photos, PhotoStory } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { formatDay, isOver, timeLabel, type EventRecord } from '../schedule/visits';
import { Shelf } from './Shelf';
import { ActionButton, DetailScreen, Hero, Passage, shareText, useOpenLink, useRecord } from './DetailScreen';

export function EventDetailScreen() {
  const { eventId } = useRoute<any>().params as { eventId: string };
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user, isAuthenticated } = useAuth();
  const { data: event, status, retry } = useRecord<EventRecord>(`/events/${eventId}`);
  const openLink = useOpenLink();
  const [sending, setSending] = useState(false);
  const [justRegistered, setJustRegistered] = useState(false);

  const start = event ? new Date(event.eventDate) : null;
  const date = start ? formatDay(start, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const time = event ? timeLabel(event.eventDate, lang) : '';
  const over = !!start && isOver({ end: start });
  const registered = justRegistered || (!!user?._id && (event?.registeredUsers ?? []).some((id) => String(id) === String(user._id)));

  const register = async () => {
    if (!isAuthenticated || !user?._id) {
      Alert.alert(t('schedule.alerts.signInRequiredTitle'), t('details.event.signInToRegister'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('auth.signIn'), onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    setSending(true);
    try {
      await api.post('/event-registration/register', { eventId, userId: user._id });
      setJustRegistered(true);
      feelDone();
      Alert.alert(t('details.event.registrationSuccessTitle'), t('details.event.registrationSuccessMessage'));
    } catch (error: any) {
      Alert.alert(t('details.event.registrationFailedTitle'), error?.response?.data?.message || t('details.event.registrationFailedMessage'));
    } finally {
      setSending(false);
    }
  };

  return (
    <DetailScreen
      status={status}
      onRetry={retry}
      missingText={t('details.event.notFound')}
      title={event?.eventName ?? ''}
      onShare={() => shareText(event?.eventName, [date, time].filter(Boolean).join(', '), event?.eventLocation)}
      hero={<Hero uri={event?.eventImage} />}
      footer={
        <>
          <PhotoStory photo={photos.rishikesh} ratio={1.5} style={styles.story} title={t('onboarding.slides.scheduleTitle')} text={t('onboarding.slides.scheduleDescription')} />
          <View style={styles.links}>
            <LinkRow icon="calendar-month-outline" title={t('home.quickLinksItems.schedule')} onPress={() => navigation.navigate('Main', { screen: 'Schedule' })} />
            <LinkRow icon="bell-outline" title={t('profile.notifications')} detail={t('onboarding.notificationsBenefits.schedule')} onPress={() => navigation.navigate('NotificationPreferences')} last />
          </View>
          <Shelf kind="Videos" />
        </>
      }
    >
      <View style={styles.facts}>
        <View style={styles.fact}>
          <LiveIcon name="calendar-blank-outline" size={24} color={colors.ink.accent} />
          <View style={styles.flex}>
            <AppText variant="title">{date}</AppText>
            {time ? <AppText tone="muted">{time}</AppText> : null}
          </View>
        </View>
        {event?.eventLocation ? (
          <View style={styles.fact}>
            <LiveIcon name="map-marker-outline" size={24} color={colors.ink.accent} />
            <View style={styles.flex}>
              <AppText variant="title">{event.eventLocation}</AppText>
              {over ? null : (
                <Pressable
                  onPress={() => openLink(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.eventLocation ?? '')}`)}
                  accessibilityRole="link"
                  style={styles.directions}
                >
                  <AppText variant="title" tone="accent">{t('schedule.directions')}</AppText>
                </Pressable>
              )}
            </View>
          </View>
        ) : null}
      </View>
      <View style={styles.block}>
        {over ? (
          <AppText tone="muted">{t('schedule.ended')}</AppText>
        ) : registered ? (
          <View style={styles.registered}>
            <LiveIcon name="check-circle" size={24} color={colors.ink.accent} />
            <AppText variant="title" tone="accent">{t('schedule.registered')}</AppText>
          </View>
        ) : (
          <ActionButton label={t('details.event.registerForEvent')} busy={sending} onPress={register} />
        )}
      </View>
      {event?.description ? <Passage text={event.description} /> : null}
    </DetailScreen>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
    flex: { flex: 1 },
    facts: { marginHorizontal: 20, marginTop: 14 },
    fact: {
      flexDirection: 'row', gap: 14, paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    directions: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 16, marginBottom: -12 },
    block: { marginHorizontal: 20 },
    links: { paddingHorizontal: 20, marginTop: 8 },
    registered: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 },
  });
