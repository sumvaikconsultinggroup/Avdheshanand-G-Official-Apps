import React, { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, Choices, ChosenFill, feelDone, feelTick, FormField, FormGroup, FormProblem, FormSwitch, isEmail, LeanIn, LiveIcon, PhotoPage, photos, PhotoStory, PressScale, Section, Steps } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { ActionButton } from './DetailScreen';

type Text = 'name' | 'email' | 'phone' | 'age' | 'occupation' | 'city' | 'state' | 'country' | 'otherSkills' | 'motivation';
type Occupation = 'student' | 'employed' | 'self-employed' | 'unemployed' | 'retired';
type Wrong = Partial<Record<Text | 'occupationType' | 'skills' | 'availability' | 'consent', string>>;

// The office reads these in English whatever the devotee's language, so the words sent are fixed.
const SKILLS = [
  { key: 'teaching', sent: 'Teaching', photo: photos.education },
  { key: 'events', sent: 'Event Management', photo: photos.satsang },
  { key: 'cooking', sent: 'Cooking', photo: photos.prasad },
  { key: 'health', sent: 'Healthcare', photo: photos.health },
  { key: 'gardening', sent: 'Gardening', photo: photos.planting },
  { key: 'music', sent: 'Music', photo: photos.harmonium },
] as const;
const TIMES = [['weekdays', 'Weekdays'], ['weekends', 'Weekends'], ['mornings', 'Mornings'], ['evenings', 'Evenings'], ['flexible', 'Flexible']] as const;
const EMPTY: Record<Text, string> = { name: '', email: '', phone: '', age: '', occupation: '', city: '', state: '', country: '', otherSkills: '', motivation: '' };

export function VolunteerScreen() {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [form, setForm] = useState(EMPTY);
  const [occupationType, setOccupationType] = useState<Occupation | ''>('');
  const [skills, setSkills] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [wrong, setWrong] = useState<Wrong>({});
  const [problem, setProblem] = useState('');
  const [sending, setSending] = useState(false);

  const works = occupationType === 'employed' || occupationType === 'self-employed';
  const clear = (key: keyof Wrong) => setWrong((now) => ({ ...now, [key]: undefined }));
  const field = (key: Text, digits?: number) => ({
    value: form[key],
    error: wrong[key],
    onChangeText: (value: string) => {
      setForm((now) => ({ ...now, [key]: digits ? value.replace(/\D/g, '').slice(0, digits) : value }));
      clear(key);
    },
  });
  const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((one) => one !== item) : [...list, item]);

  const send = async () => {
    const allSkills = [...skills, ...form.otherSkills.split(',').map((one) => one.trim()).filter(Boolean)];
    const age = Number(form.age);
    const found: Wrong = {};
    if (!form.name.trim()) found.name = t('contact.errors.nameRequired');
    if (!form.email.trim()) found.email = t('contact.errors.emailRequired');
    else if (!isEmail(form.email)) found.email = t('contact.errors.emailValid');
    if (form.phone.length !== 10) found.phone = t('profile.errors.phoneInvalid');
    if (!form.age || age < 18 || age > 100) found.age = t('volunteer.errors.age');
    if (!occupationType) found.occupationType = t('volunteer.errors.occupationType');
    if (works && !form.occupation.trim()) found.occupation = t('volunteer.errors.occupation');
    if (allSkills.length === 0) found.skills = t('volunteer.errors.skills');
    if (times.length === 0) found.availability = t('volunteer.errors.availability');
    if (form.motivation.trim().length < 50) found.motivation = t('volunteer.errors.motivation', { number: form.motivation.trim().length });
    if (!consent) found.consent = t('volunteer.errors.consent');
    setWrong(found);
    if (Object.keys(found).length > 0) {
      setProblem(t('volunteer.errors.check'));
      return;
    }

    setProblem('');
    setSending(true);
    try {
      await api.post('/volunteer', {
        fullName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        age,
        occupationType,
        occupation: (works && form.occupation.trim()) || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        country: form.country.trim() || undefined,
        skills: allSkills,
        availability: times,
        motivation: form.motivation.trim(),
        consent,
      });
      feelDone();
      Alert.alert(t('volunteer.sentTitle'), t('volunteer.sentText'), [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
    } catch (error: any) {
      setProblem(error.response?.data?.message || t('volunteer.errors.send'));
    } finally {
      setSending(false);
    }
  };

  const occupations: Record<Occupation, string> = {
    student: t('volunteer.occupations.student'),
    employed: t('volunteer.occupations.employed'),
    'self-employed': t('volunteer.occupations.selfEmployed'),
    unemployed: t('volunteer.occupations.unemployed'),
    retired: t('volunteer.occupations.retired'),
  };

  return (
    <PhotoPage title={t('home.quickLinksItems.volunteer')} lead={t('volunteer.lead')} photo={photos.planting} tall={0.92} scrollRef={page}>
      <Section title={t('volunteer.skillsTitle')}>
        <AppText tone="muted" style={styles.hint}>{t('volunteer.skillsHint')}</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.skills}>
          {SKILLS.map(({ key, sent, photo }) => {
            const chosen = skills.includes(sent);
            const label = t(`volunteer.skills.${key}`);
            return (
              <PressScale
                key={key}
                onPress={() => { feelTick(); setSkills((now) => toggle(now, sent)); clear('skills'); }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: chosen }}
                accessibilityLabel={label}
                style={{ width: 148 * Math.min(fontScale, 1.5) }}
                innerStyle={[styles.skillPhoto, { borderColor: chosen ? colors.primary.brand : colors.surface.line, backgroundColor: colors.primary.deepRed }]}
              >
                <LeanIn><Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /></LeanIn>
                <LinearGradient colors={['rgba(30,8,6,0)', 'rgba(30,8,6,0.88)']} locations={[0.25, 0.8]} style={StyleSheet.absoluteFill} />
                {chosen ? <View style={[styles.tick, { backgroundColor: colors.primary.brand }]}><LiveIcon active name="check" size={20} color="#FFFFFF" /></View> : null}
                <AppText variant="title" color="#FFFFFF">{label}</AppText>
              </PressScale>
            );
          })}
        </ScrollView>
        <View style={styles.pad}>
          <FormField label={t('volunteer.otherSkills')} {...field('otherSkills')} error={wrong.skills} onChangeText={(value) => { setForm((now) => ({ ...now, otherSkills: value })); clear('skills'); }} />
          <FormGroup label={t('volunteer.timesTitle')} error={wrong.availability}>
            <View style={styles.times}>
              {TIMES.map(([key, sent]) => {
                const chosen = times.includes(sent);
                return (
                  <PressScale
                    key={key}
                    onPress={() => { feelTick(); setTimes((now) => toggle(now, sent)); clear('availability'); }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: chosen }}
                    accessibilityLabel={t(`volunteer.times.${key}`)}
                    innerStyle={[styles.time, { backgroundColor: colors.surface.sunken, overflow: 'hidden' }]}
                  >
                    <ChosenFill on={chosen} />
                    <LiveIcon active={chosen} name={chosen ? 'check' : 'plus'} size={18} color={chosen ? '#FFFFFF' : colors.ink.muted} />
                    <AppText variant="title" color={chosen ? '#FFFFFF' : colors.ink.strong}>{`${t(`volunteer.times.${key}`)} `}</AppText>
                  </PressScale>
                );
              })}
            </View>
          </FormGroup>
        </View>
      </Section>

      <Section title={t('volunteer.youTitle')}>
        <View style={styles.pad}>
          <FormField label={t('auth.fullName')} {...field('name')} autoCapitalize="words" autoComplete="name" />
          <FormField label={t('contact.emailAddress')} {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
          <FormField label={t('schedule.phone')} {...field('phone', 10)} keyboardType="phone-pad" maxLength={10} autoComplete="tel" />
          <FormField label={t('volunteer.age')} {...field('age', 3)} keyboardType="number-pad" maxLength={3} />
          <FormGroup label={t('volunteer.occupationType')} error={wrong.occupationType}>
            <Choices options={occupations} value={occupationType as Occupation} onChange={(next) => { setOccupationType(next); clear('occupationType'); }} />
          </FormGroup>
          {works ? <FormField label={t('volunteer.occupation')} {...field('occupation')} /> : null}
          <FormField label={`${t('volunteer.city')} (${t('common.optional')})`} {...field('city')} autoCapitalize="words" />
          <FormField label={`${t('volunteer.state')} (${t('common.optional')})`} {...field('state')} autoCapitalize="words" />
          <FormField label={`${t('volunteer.country')} (${t('common.optional')})`} {...field('country')} autoCapitalize="words" />
          <FormField label={t('volunteer.why')} {...field('motivation')} multiline />
          <FormSwitch label={t('volunteer.consent')} value={consent} onChange={(next) => { setConsent(next); clear('consent'); }} />
          {wrong.consent ? <AppText variant="label" tone="accent">{wrong.consent}</AppText> : null}
          {problem ? <FormProblem text={problem} /> : null}
          <ActionButton label={t('volunteer.send')} icon="hand-heart" onPress={send} busy={sending} />
        </View>
      </Section>

      <PhotoStory photo={photos.serving} ratio={1.5} title={t('more.after.title')} style={styles.after} />
      <Steps
        items={[
          { icon: 'email-open-outline', title: t('more.after.officeTitle'), text: t('more.after.officeText') },
          { icon: 'phone-outline', title: t('more.after.replyTitle'), text: t('more.after.replyText') },
        ]}
      />
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  after: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  hint: { paddingHorizontal: 20, marginTop: -8, marginBottom: 14 },
  skills: { paddingHorizontal: 20, gap: 12 },
  skillPhoto: { minHeight: 176, borderRadius: 20, borderWidth: 3, overflow: 'hidden', justifyContent: 'flex-end', padding: 12 },
  tick: { position: 'absolute', right: 8, top: 8, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  time: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRadius: 24 },
});
