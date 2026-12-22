import React, { useMemo, useState } from 'react';
import { Alert, Keyboard, StyleSheet } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, Choices, FormBody, FormField, FormGroup, FullPage, PressScale, isEmail, isPhone } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { localized } from '../home/useHomeData';
import { dateLabel, isOver, type Entry, type Visit } from './visits';

// The server accepts these exact English values; only the label is translated.
export const PURPOSES = {
  'Personal Guidance': 'personalGuidance',
  'Spiritual Discussion': 'spiritualDiscussion',
  'Community Event': 'communityEvent',
  'Organization Collaboration': 'organizationCollaboration',
  'Media Interview': 'mediaInterview',
  'Educational Institution Visit': 'educationalVisit',
  'Cultural Program': 'culturalProgram',
  'Charitable Work Discussion': 'charitableDiscussion',
  Other: 'other',
} as const;
export const TIMES = { Morning: 'morning', Afternoon: 'afternoon', Evening: 'evening', 'Whole Day': 'wholeDay' } as const;

interface Props { entry: Entry & { visit: Visit }; onClose: () => void; onSent: () => void }

export function AppointmentRequest({ entry, onClose, onSent }: Props) {
  const { visit } = entry;
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const slots = useMemo(
    () =>
      (visit.slotStats?.length ? visit.slotStats : visit.timeSlots ?? [])
        .map((slot) => ({ ...slot, start: new Date(slot.startDate), end: new Date(slot.endDate ?? slot.startDate) }))
        .filter((slot) => !isOver(slot)),
    [visit],
  );
  const [slotIndex, setSlotIndex] = useState(() => Math.max(0, slots.findIndex((slot) => !slot.isBlocked)));
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', additionalInfo: '' });
  const [purpose, setPurpose] = useState<keyof typeof PURPOSES>('Personal Guidance');
  const [preferredTime, setPreferredTime] = useState<keyof typeof TIMES>('Morning');
  const [checked, setChecked] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');

  const slot = slots[slotIndex];
  const wrong = {
    name: !form.name.trim(),
    email: !isEmail(form.email),
    phone: !isPhone(form.phone),
  };

  const send = async () => {
    Keyboard.dismiss();
    setChecked(true);
    if (!slot || slot.isBlocked) return setProblem(t('schedule.alerts.unavailableMessage'));
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) return setProblem(t('schedule.alerts.missingDetailsMessage'));
    if (wrong.email || wrong.phone) return setProblem(t('schedule.checkDetails'));

    setProblem('');
    setSending(true);
    try {
      await api.post('/scheduleRegistration', {
        userId: user?._id,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        purpose,
        preferredTime,
        additionalInfo: form.additionalInfo.trim(),
        language: lang,
        requestedSchedule: {
          scheduleId: visit._id,
          eventDate: slot.startDate,
          eventTime: slot.period || preferredTime,
          eventLocation: localized(visit.publicLocation, visit.locations, lang),
          eventDetails: localized(visit.publicNotes, '', lang),
          baseLocation: visit.baseLocation,
        },
      });
      onSent();
      Alert.alert(t('schedule.alerts.requestSentTitle'), t('schedule.alerts.requestSentMessage'));
    } catch (error: any) {
      setProblem(error?.response?.data?.message || `${t('schedule.alerts.requestFailedTitle')}. ${t('schedule.alerts.requestFailedMessage')}`);
      setSending(false);
    }
  };

  const input = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (value: string) => { setProblem(''); setForm((prev) => ({ ...prev, [key]: value })); },
  });
  const words = <T extends string>(options: Record<T, string>, prefix: string) =>
    Object.fromEntries((Object.keys(options) as T[]).map((key) => [key, t(`${prefix}.${options[key]}`)])) as Record<T, string>;

  return (
    <FullPage title={t('schedule.requestAppointment')} onClose={onClose}>
      <FormBody problem={problem} submitLabel={t('schedule.submitAppointmentRequest')} busy={sending} onSubmit={send}>
        <AppText variant="heading">{entry.title}</AppText>
        {slots.length > 1 ? (
          <FormGroup label={t('schedule.chooseScheduleDate')}>
            {slots.map((option, index) => {
              const selected = index === slotIndex;
              return (
                <PressScale
                  key={option.startDate}
                  onPress={() => setSlotIndex(index)}
                  disabled={option.isBlocked}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: option.isBlocked }}
                  innerStyle={[styles.slot, selected && { borderColor: colors.ink.accent }]}
                >
                  <Icon name={selected ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={option.isBlocked ? colors.surface.line : colors.ink.accent} />
                  <AppText variant="title" tone={option.isBlocked ? 'muted' : 'strong'} style={styles.flex}>{dateLabel(option, lang)}</AppText>
                  <AppText tone="muted">
                    {option.isBlocked ? t('schedule.full') : t('schedule.openCount', { count: option.remainingCapacity ?? option.slotCapacity ?? visit.maxPeople ?? 0 })}
                  </AppText>
                </PressScale>
              );
            })}
          </FormGroup>
        ) : slot ? <AppText tone="muted" style={styles.date}>{dateLabel(slot, lang)}</AppText> : null}

        <FormField {...input('name')} label={t('schedule.fullName')} wrong={checked && wrong.name} placeholder={t('schedule.placeholders.name')} autoComplete="name" autoCapitalize="words" />
        <FormField {...input('email')} label={t('schedule.email')} wrong={checked && wrong.email} placeholder={t('schedule.placeholders.email')} autoComplete="email" keyboardType="email-address" autoCapitalize="none" />
        <FormField {...input('phone')} label={t('schedule.phone')} wrong={checked && wrong.phone} placeholder={t('schedule.placeholders.phone')} autoComplete="tel" keyboardType="phone-pad" />
        <FormGroup label={t('schedule.meetingPurpose')}>
          <Choices options={words(PURPOSES, 'schedule.purposeOptions')} value={purpose} onChange={setPurpose} />
        </FormGroup>
        <FormGroup label={t('schedule.preferredTime')}>
          <Choices options={words(TIMES, 'schedule.preferredTimes')} value={preferredTime} onChange={setPreferredTime} />
        </FormGroup>
        <FormField {...input('additionalInfo')} label={t('schedule.additionalInfo')} placeholder={t('schedule.placeholders.additionalInfo')} multiline />
      </FormBody>
    </FullPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    date: { marginTop: 4 },
    slot: {
      flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8,
      borderRadius: 14, borderWidth: 1, borderColor: colors.surface.line, backgroundColor: colors.surface.card,
    },
  });
