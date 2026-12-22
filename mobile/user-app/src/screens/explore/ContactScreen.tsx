import React, { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, feelDone, FormField, FormProblem, isEmail, LinkRow, PhotoPage, photos, PhotoStory, RoundActions, Section, Steps } from '../../components/common';
import api from '../../services/api';
import { ActionButton } from './DetailScreen';
import { ASHRAM, openAddress } from './ashram';

type Field = 'name' | 'email' | 'subject' | 'message';

/** The Ashram office. Also opens as "Write to Swami Ji" and for Mantra Diksha, with its own words and subject. */
export function ContactScreen() {
  const params = useRoute<any>().params ?? {};
  const { t } = useTranslation();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const empty = { name: '', email: '', subject: params.prefillSubject || 'General Message', message: '' };
  const [form, setForm] = useState<Record<Field, string>>(empty);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);

  const field = (key: Field) => ({
    value: form[key],
    error: errors[key],
    onChangeText: (value: string) => {
      setForm((now) => ({ ...now, [key]: value }));
      setErrors((now) => ({ ...now, [key]: undefined }));
    },
  });

  const send = async () => {
    const wrong: typeof errors = {};
    if (!form.name.trim()) wrong.name = t('contact.errors.nameRequired');
    if (!form.email.trim()) wrong.email = t('contact.errors.emailRequired');
    else if (!isEmail(form.email)) wrong.email = t('contact.errors.emailValid');
    if (!form.subject.trim()) wrong.subject = t('contact.errors.subjectRequired');
    if (!form.message.trim()) wrong.message = t('contact.errors.messageRequired');
    else if (form.message.trim().length < 10) wrong.message = t('contact.errors.messageMin');
    setErrors(wrong);
    setProblem('');
    if (Object.keys(wrong).length > 0) return;

    setSending(true);
    try {
      await api.post('/connect', { fullName: form.name, email: form.email, subject: form.subject, message: form.message });
      feelDone();
      Alert.alert(t('contact.successTitle'), t('contact.successMessage'), [{ text: t('common.ok'), onPress: () => setForm(empty) }]);
    } catch (error: any) {
      setProblem(error.response?.data?.message || t('contact.errors.submitFailed'));
    } finally {
      setSending(false);
    }
  };

  return (
    <PhotoPage
      title={params.titleOverride || t('contact.title')}
      lead={params.introTextOverride || t('contact.introText')}
      photo={params.prefillSubject ? photos.marigolds : photos.haridwar}
      tall={0.8}
      scrollRef={page}
    >
      <RoundActions
        items={[
          { icon: 'phone', label: t('contact.phone'), onPress: () => ASHRAM.open(`tel:${ASHRAM.phone.replace(/\s/g, '')}`) },
          { icon: 'email', label: t('contact.email'), onPress: () => ASHRAM.open(`mailto:${ASHRAM.email}`) },
          { icon: 'map-marker', label: t('contact.address'), onPress: openAddress },
        ]}
      />

      <Section title={t('contact.formTitle')}>
        <View style={styles.pad}>
          <FormField label={t('contact.yourName')} {...field('name')} autoCapitalize="words" autoComplete="name" />
          <FormField label={t('contact.emailAddress')} {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          {params.prefillSubject ? null : <FormField label={t('contact.subject')} {...field('subject')} />}
          <FormField label={t('contact.yourMessage')} {...field('message')} placeholder={params.messagePlaceholder || t('contact.placeholders.message')} multiline />
          {problem ? <FormProblem text={problem} /> : null}
          <ActionButton label={t('contact.sendMessage')} icon="send" onPress={send} busy={sending} />
        </View>
      </Section>

      <PhotoStory photo={photos.letter} ratio={1.5} title={t('more.after.title')} style={styles.after} />
      <Steps
        items={[
          { icon: 'email-open-outline', title: t('more.after.officeTitle'), text: t('more.after.officeText') },
          { icon: 'reply-outline', title: t('more.after.replyTitle'), text: t('more.after.replyText') },
        ]}
      />

      <Section title={t('schedule.ashram')}>
        <View style={styles.pad}>
          <LinkRow icon="map-marker-outline" title={ASHRAM.address} detail={t('schedule.directions')} onPress={openAddress} />
          <LinkRow icon="phone-outline" title={ASHRAM.phone} detail={t('contact.phone')} onPress={() => ASHRAM.open(`tel:${ASHRAM.phone.replace(/\s/g, '')}`)} />
          <LinkRow icon="email-outline" title={ASHRAM.email} detail={t('contact.email')} onPress={() => ASHRAM.open(`mailto:${ASHRAM.email}`)} />
          <LinkRow icon="web" title={ASHRAM.website} onPress={() => ASHRAM.open(`https://${ASHRAM.website}`)} last />
          <AppText variant="reading" tone="muted" style={styles.close}>{t('contact.footerSubtext')}</AppText>
        </View>
      </Section>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  after: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  close: { textAlign: 'center', marginTop: 24 },
});
