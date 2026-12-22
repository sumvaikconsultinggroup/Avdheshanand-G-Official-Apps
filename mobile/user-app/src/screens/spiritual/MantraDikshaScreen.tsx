import React, { useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  AppText, Choices, FormBody, FormField, FormGroup, FullPage, PhotoPage, photos, PhotoStory, PlainButton, Points, PressScale, Section,
} from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';

type Gender = 'Male' | 'Female' | 'Other';
type UploadField = 'aadhaarDocument' | 'passportDocument' | 'recentPhoto';

interface SelectedFile {
  uri: string;
  name: string;
  type: string;
}

interface FormDataState {
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  nationality: string;
  mobileNumber: string;
  email: string;
  whatsappNumber: string;
  aadhaarNumber: string;
  passportNumber: string;
  spiritualIntent: string;
  spiritualPath: string;
  previousDiksha: string;
}

interface FormErrors {
  fullName?: string;
  dateOfBirth?: string;
  nationality?: string;
  mobileNumber?: string;
  whatsappNumber?: string;
  email?: string;
  aadhaarNumber?: string;
  passportNumber?: string;
  spiritualIntent?: string;
  aadhaarDocument?: string;
  passportDocument?: string;
  recentPhoto?: string;
}

const INITIAL_FORM: FormDataState = {
  fullName: '',
  dateOfBirth: '',
  gender: 'Male',
  nationality: 'Indian',
  mobileNumber: '',
  email: '',
  whatsappNumber: '',
  aadhaarNumber: '',
  passportNumber: '',
  spiritualIntent: '',
  spiritualPath: '',
  previousDiksha: '',
};

const GENDER_OPTIONS: Gender[] = ['Male', 'Female', 'Other'];

// Aadhaar format check: exactly 12 digits and never starts with 0 or 1
// (UIDAI format rule). We intentionally do NOT enforce the Verhoeff checksum —
// it falsely rejects valid real-world numbers, so format validation is the
// reliable choice for accepting genuine Aadhaar entries.
function isValidAadhaar(value: string): boolean {
  return /^[2-9]\d{11}$/.test(value.replace(/\D/g, ''));
}

// Indian mobile numbers are exactly 10 digits and start with 6-9.
const isValidMobile = (value: string): boolean => /^[6-9]\d{9}$/.test(value.replace(/\D/g, ''));

// What each page of the form asks for, so a mistake is shown on the page that holds it.
const STEP_FIELDS: (keyof FormErrors)[][] = [
  ['fullName', 'dateOfBirth', 'nationality', 'mobileNumber', 'whatsappNumber', 'email'],
  ['spiritualIntent'],
  ['aadhaarNumber', 'passportNumber', 'aadhaarDocument', 'passportDocument', 'recentPhoto'],
];

export function MantraDikshaScreen({ navigation }: any) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t, i18n } = useTranslation();
  const isHindi = (i18n.resolvedLanguage || i18n.language || 'en').startsWith('hi');

  const copy = useMemo(
    () =>
      isHindi
        ? {
            title: 'मंत्र दीक्षा',
            subtitle: 'अपने फ़ोन से सीधे पंजीकरण करें। आश्रम कार्यालय आपके आवेदन की समीक्षा करेगा और अगले चरणों के लिए आपसे संपर्क करेगा।',
            inPersonOnly: 'दीक्षा केवल व्यक्तिगत उपस्थिति में दी जाती है। पंजीकरण अनुमोदन की गारंटी नहीं है।',
            personalDetails: 'व्यक्तिगत विवरण',
            spiritualDetails: 'आध्यात्मिक विवरण',
            documents: 'दस्तावेज़ अपलोड',
            uploadHint: 'फोटो या स्कैन दोनों मान्य हैं।',
            fullName: 'पूरा नाम',
            dob: 'जन्म तिथि',
            gender: 'लिंग',
            nationality: 'राष्ट्रीयता',
            mobile: 'मोबाइल नंबर',
            email: 'ईमेल',
            whatsapp: 'व्हाट्सऐप नंबर',
            aadhaar: 'आधार नंबर',
            passport: 'पासपोर्ट नंबर',
            spiritualIntent: 'दीक्षा लेने का आध्यात्मिक भाव',
            spiritualPath: 'अब तक की साधना / आध्यात्मिक पथ',
            previousDiksha: 'पूर्व दीक्षा या आध्यात्मिक परंपरा',
            aadhaarDocument: 'आधार दस्तावेज़',
            passportDocument: 'पासपोर्ट दस्तावेज़',
            recentPhoto: 'हाल का फोटो',
            pickImage: 'गैलरी से चुनें',
            changeImage: 'बदलें',
            removeImage: 'हटाएं',
            indian: 'भारतीय',
            international: 'अंतरराष्ट्रीय',
            start: 'पंजीकरण शुरू करें',
            next: 'आगे बढ़ें',
            submit: 'पंजीकरण भेजें',
            successTitle: 'पंजीकरण सफल',
            successMessage: 'आपका मंत्र दीक्षा आवेदन सफलतापूर्वक भेज दिया गया है। आश्रम कार्यालय शीघ्र ही आपके आवेदन की समीक्षा करेगा और अगले चरणों के लिए आपसे संपर्क करेगा। हरि ॐ 🙏',
            validationRequired: 'यह फ़ील्ड आवश्यक है',
            validationEmail: 'कृपया सही ईमेल दर्ज करें',
            validationPhone: 'कृपया सही मोबाइल नंबर दर्ज करें',
            validationDob: 'जन्म तिथि YYYY-MM-DD प्रारूप में दर्ज करें',
            validationDobPast: 'जन्म तिथि भविष्य की नहीं हो सकती',
            validationAadhaar: 'कृपया 12 अंकों का आधार नंबर दर्ज करें',
            validationPassport: 'कृपया पासपोर्ट नंबर दर्ज करें',
            validationIntent: 'कृपया कम से कम 20 अक्षरों में अपना भाव लिखें',
            validationDocument: 'यह दस्तावेज़ आवश्यक है',
            uploadPermission: 'मीडिया लाइब्रेरी की अनुमति आवश्यक है',
            uploadFailed: 'दस्तावेज़ चुनने में समस्या हुई',
            submitFailed: 'पंजीकरण भेजने में समस्या हुई',
          }
        : {
            title: 'Mantra Diksha',
            subtitle: 'Register directly from your phone. The Ashram office will review your application and reach out to you with the next steps.',
            inPersonOnly: 'Diksha is offered only in person. Registration does not guarantee approval.',
            personalDetails: 'Personal Details',
            spiritualDetails: 'Spiritual Details',
            documents: 'Document Uploads',
            uploadHint: 'Photos or scans are both accepted.',
            fullName: 'Full Name',
            dob: 'Date of Birth',
            gender: 'Gender',
            nationality: 'Nationality',
            mobile: 'Mobile Number',
            email: 'Email Address',
            whatsapp: 'WhatsApp Number',
            aadhaar: 'Aadhaar Number',
            passport: 'Passport Number',
            spiritualIntent: 'Spiritual Intent for Seeking Diksha',
            spiritualPath: 'Current Spiritual Path / Practice',
            previousDiksha: 'Previous Diksha or Spiritual Lineage',
            aadhaarDocument: 'Aadhaar Document',
            passportDocument: 'Passport Document',
            recentPhoto: 'Recent Photo',
            pickImage: 'Choose from Gallery',
            changeImage: 'Change',
            removeImage: 'Remove',
            indian: 'Indian',
            international: 'International',
            start: 'Start registration',
            next: 'Continue',
            submit: 'Submit Registration',
            successTitle: 'Registration Submitted',
            successMessage: 'Your Mantra Diksha application has been submitted successfully. The Ashram office will review it shortly and reach out to you with the next steps. Hari Om 🙏',
            validationRequired: 'This field is required',
            validationEmail: 'Please enter a valid email address',
            validationPhone: 'Please enter a valid mobile number',
            validationDob: 'Use YYYY-MM-DD format',
            validationDobPast: 'Date of birth cannot be in the future',
            validationAadhaar: 'Please enter a valid 12-digit Aadhaar number',
            validationPassport: 'Please enter your passport number',
            validationIntent: 'Please share at least 20 characters about your spiritual intent',
            validationDocument: 'This document is required',
            uploadPermission: 'Media library access is required to upload documents',
            uploadFailed: 'Unable to select file',
            submitFailed: 'Unable to submit registration',
          },
    [isHindi]
  );

  const [formData, setFormData] = useState<FormDataState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [problem, setProblem] = useState('');
  const [files, setFiles] = useState<Record<UploadField, SelectedFile | null>>({
    aadhaarDocument: null,
    passportDocument: null,
    recentPhoto: null,
  });

  const isIndian = formData.nationality.trim().toLowerCase().includes('india');

  const [showDatePicker, setShowDatePicker] = useState(false);

  // Bounds for the date-of-birth calendar: never in the future, never older
  // than 120 years. Computed once so the picker can't drift between renders.
  const maxDob = useMemo(() => new Date(), []);
  const minDob = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 120);
    return d;
  }, []);

  const formatDob = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // Value shown in the picker: the entered DOB if valid, otherwise a sensible
  // starting point (~25 years ago) so the user isn't scrolling from today.
  const pickerValue = useMemo(() => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) {
      const parsed = new Date(`${formData.dateOfBirth}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const fallback = new Date();
    fallback.setFullYear(fallback.getFullYear() - 25);
    return fallback;
  }, [formData.dateOfBirth]);

  const displayDob = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) return '';
    return pickerValue.toLocaleDateString(isHindi ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [formData.dateOfBirth, pickerValue, isHindi]);

  const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    // Android shows a one-shot dialog; close it on any result.
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'set' && selected) {
      updateField('dateOfBirth', formatDob(selected));
    }
  };

  const updateField = (field: keyof FormDataState, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const setNationalityMode = (mode: 'Indian' | 'International') => {
    setFormData((current) => ({
      ...current,
      nationality: mode === 'Indian' ? 'Indian' : current.nationality === 'Indian' ? 'International' : current.nationality,
      aadhaarNumber: mode === 'Indian' ? current.aadhaarNumber : '',
      passportNumber: mode === 'Indian' ? '' : current.passportNumber,
    }));
    setFiles((current) => ({
      ...current,
      aadhaarDocument: mode === 'Indian' ? current.aadhaarDocument : null,
      passportDocument: mode === 'Indian' ? null : current.passportDocument,
    }));
    setErrors((current) => ({
      ...current,
      aadhaarNumber: undefined,
      passportNumber: undefined,
      aadhaarDocument: undefined,
      passportDocument: undefined,
    }));
  };

  const pickImage = async (field: UploadField) => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(copy.uploadFailed, copy.uploadPermission);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.85,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const fileName = asset.fileName || `${field}-${Date.now()}.jpg`;
      const fileType = asset.mimeType || 'image/jpeg';

      setFiles((current) => ({
        ...current,
        [field]: {
          uri: asset.uri,
          name: fileName,
          type: fileType,
        },
      }));

      if (errors[field]) {
        setErrors((current) => ({ ...current, [field]: undefined }));
      }
    } catch (error) {
      Alert.alert(copy.uploadFailed, copy.uploadFailed);
    }
  };

  const removeFile = (field: UploadField) => {
    setFiles((current) => ({ ...current, [field]: null }));
  };

  const findErrors = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!formData.fullName.trim()) nextErrors.fullName = copy.validationRequired;

    const dob = formData.dateOfBirth.trim();
    if (!dob) {
      nextErrors.dateOfBirth = copy.validationRequired;
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      nextErrors.dateOfBirth = copy.validationDob;
    } else {
      const parsed = new Date(`${dob}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) {
        nextErrors.dateOfBirth = copy.validationDob;
      } else if (parsed > new Date()) {
        nextErrors.dateOfBirth = copy.validationDobPast;
      }
    }

    if (!formData.nationality.trim()) nextErrors.nationality = copy.validationRequired;

    if (!formData.mobileNumber.trim()) {
      nextErrors.mobileNumber = copy.validationRequired;
    } else if (!isValidMobile(formData.mobileNumber)) {
      nextErrors.mobileNumber = copy.validationPhone;
    }

    // WhatsApp is optional, but if provided it must be a valid 10-digit number.
    if (formData.whatsappNumber.trim() && !isValidMobile(formData.whatsappNumber)) {
      nextErrors.whatsappNumber = copy.validationPhone;
    }

    if (!formData.email.trim()) {
      nextErrors.email = copy.validationRequired;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      nextErrors.email = copy.validationEmail;
    }

    if (!formData.spiritualIntent.trim()) {
      nextErrors.spiritualIntent = copy.validationRequired;
    } else if (formData.spiritualIntent.trim().length < 20) {
      nextErrors.spiritualIntent = copy.validationIntent;
    }

    if (isIndian) {
      if (!isValidAadhaar(formData.aadhaarNumber)) {
        nextErrors.aadhaarNumber = copy.validationAadhaar;
      }
      if (!files.aadhaarDocument) {
        nextErrors.aadhaarDocument = copy.validationDocument;
      }
    } else {
      if (!formData.passportNumber.trim()) {
        nextErrors.passportNumber = copy.validationPassport;
      }
      if (!files.passportDocument) {
        nextErrors.passportDocument = copy.validationDocument;
      }
    }

    return nextErrors;
  };

  /** Checks one step; the first step with something wrong is the one shown. */
  const checkStep = (at: number) => {
    const wrong = findErrors();
    const here = Object.fromEntries(STEP_FIELDS[at].filter((field) => wrong[field]).map((field) => [field, wrong[field]]));
    setErrors(here);
    setProblem(Object.keys(here).length > 0 ? t('schedule.alerts.missingDetailsTitle') : '');
    return Object.keys(here).length === 0;
  };

  const goOn = () => {
    if (!checkStep(step)) return;
    if (step < STEP_FIELDS.length - 1) setStep(step + 1);
    else handleSubmit();
  };
  const goBack = () => {
    setProblem('');
    setErrors({});
    if (step > 0) setStep(step - 1);
    else setOpen(false);
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);

      const payload = new FormData();
      payload.append('fullName', formData.fullName.trim());
      payload.append('dateOfBirth', formData.dateOfBirth.trim());
      payload.append('gender', formData.gender);
      payload.append('nationality', formData.nationality.trim());
      payload.append('mobileNumber', formData.mobileNumber.trim());
      payload.append('email', formData.email.trim());

      if (formData.whatsappNumber.trim()) payload.append('whatsappNumber', formData.whatsappNumber.trim());
      if (formData.spiritualIntent.trim()) payload.append('spiritualIntent', formData.spiritualIntent.trim());
      if (formData.spiritualPath.trim()) payload.append('spiritualPath', formData.spiritualPath.trim());
      if (formData.previousDiksha.trim()) payload.append('previousDiksha', formData.previousDiksha.trim());

      if (isIndian) {
        payload.append('aadhaarNumber', formData.aadhaarNumber.replace(/\D/g, ''));
        if (files.aadhaarDocument) {
          payload.append('aadhaarDocument', files.aadhaarDocument as any);
        }
      } else {
        payload.append('passportNumber', formData.passportNumber.trim());
        if (files.passportDocument) {
          payload.append('passportDocument', files.passportDocument as any);
        }
      }

      if (files.recentPhoto) {
        payload.append('recentPhoto', files.recentPhoto as any);
      }

      await api.post('/mantra-diksha', payload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setFormData(INITIAL_FORM);
      setFiles({
        aadhaarDocument: null,
        passportDocument: null,
        recentPhoto: null,
      });
      setErrors({});
      setStep(0);
      setOpen(false);

      Alert.alert(copy.successTitle, copy.successMessage, [
        {
          text: t('common.ok'),
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.response?.data?.error || copy.submitFailed;
      setProblem(message);
    } finally {
      setSubmitting(false);
    }
  };

  const genders: Record<Gender, string> = isHindi ? { Male: 'पुरुष', Female: 'महिला', Other: 'अन्य' } : { Male: 'Male', Female: 'Female', Other: 'Other' };

  const input = (field: keyof FormDataState, label: string, props: Partial<React.ComponentProps<typeof FormField>> & { digits?: number } = {}) => {
    const { digits, ...rest } = props;
    return (
      <FormField
        label={label}
        value={formData[field]}
        error={errors[field as keyof FormErrors]}
        onChangeText={(value) => updateField(field, digits ? value.replace(/\D/g, '').slice(0, digits) : value)}
        {...(digits ? { keyboardType: 'number-pad' as const, maxLength: digits } : null)}
        {...rest}
      />
    );
  };

  const upload = (field: UploadField, label: string) => {
    const chosen = files[field];
    return (
      <FormGroup label={label} error={errors[field]}>
        {chosen ? (
          <View style={styles.chosen}>
            <Image source={{ uri: chosen.uri }} style={styles.preview} contentFit="cover" accessible={false} />
            <View style={styles.chosenActions}>
              <PlainButton label={copy.changeImage} icon="image-edit-outline" onPress={() => pickImage(field)} />
              <PlainButton label={copy.removeImage} icon="close" onPress={() => removeFile(field)} />
            </View>
          </View>
        ) : (
          <PressScale onPress={() => pickImage(field)} accessibilityLabel={`${label}. ${copy.pickImage}`} innerStyle={[styles.drop, errors[field] ? styles.dropWrong : null]}>
            <Icon name="image-plus" size={28} color={colors.ink.accent} />
            <AppText variant="title" tone="accent">{copy.pickImage}</AppText>
            <AppText tone="muted" style={styles.centered}>{copy.uploadHint}</AppText>
          </PressScale>
        )}
      </FormGroup>
    );
  };

  const steps = [copy.personalDetails, copy.spiritualDetails, copy.documents];

  return (
    <PhotoPage title={copy.title} lead={copy.subtitle} photo={photos.yajna} tall={0.98}>
      <View style={styles.pad}>
        <ActionButton label={copy.start} icon="pencil-outline" onPress={() => setOpen(true)} />
        <AppText tone="muted" style={styles.note}>{copy.inPersonOnly}</AppText>
      </View>

      <Section title={t('mantraDikshaScreen.introTitle')}>
        <AppText variant="reading" style={styles.pad}>{t('mantraDikshaScreen.introText')}</AppText>
      </Section>

      <View style={styles.band}>
        <AppText variant="heading" color="#FFFFFF" accessibilityRole="header">{t('mantraDikshaScreen.readinessTitle')}</AppText>
        <Points onDark items={(['one', 'two', 'three', 'four'] as const).map((key) => t(`mantraDikshaScreen.readiness.${key}`))} />
      </View>

      <Section title={t('mantraDikshaScreen.registrationTitle')}>
        <View style={styles.steps}>
          {steps.map((name, i) => (
            <View key={name} style={styles.stepRow}>
              <View style={styles.stepMark}><AppText variant="heading" color="#FFFFFF">{String(i + 1)}</AppText></View>
              <AppText variant="title" style={styles.flex}>{name}</AppText>
            </View>
          ))}
        </View>
        <PhotoStory
          style={styles.after} photo={photos.himalaya}
          title={t('missionScreen.teachings.two.title')} text={t('missionScreen.teachings.two.description')}
        />
      </Section>

      <View style={[styles.pad, styles.ask]}>
        <PlainButton
          label={t('contact.title')} icon="email-outline"
          onPress={() => navigation.navigate('ContactForm', {
            prefillSubject: 'Mantra Diksha Registration',
            titleOverride: t('mantraDikshaScreen.contactTitle'),
            introTitleOverride: t('mantraDikshaScreen.contactTitle'),
            introTextOverride: t('mantraDikshaScreen.contactSubtitle'),
            messagePlaceholder: t('mantraDikshaScreen.contactPlaceholder'),
          })}
        />
      </View>

      {open ? (
        <FullPage title={copy.title} onClose={goBack} closeIcon={step > 0 ? 'arrow-left' : 'close'}>
          <View style={styles.progress} accessible accessibilityLabel={`${step + 1} / ${steps.length}. ${steps[step]}`}>
            {steps.map((name, i) => <View key={name} style={[styles.bar, i <= step && styles.barOn]} />)}
          </View>
          <FormBody key={step} problem={problem} submitLabel={step === steps.length - 1 ? copy.submit : copy.next} busy={submitting} onSubmit={goOn}>
            <AppText variant="display" style={styles.stepTitle} accessibilityRole="header">{steps[step]}</AppText>
            {step === 0 ? (
              <>
                {input('fullName', copy.fullName, { autoCapitalize: 'words', autoComplete: 'name' })}
                <FormGroup label={copy.dob} error={errors.dateOfBirth}>
                  <Pressable onPress={() => setShowDatePicker(true)} accessibilityRole="button" accessibilityLabel={`${copy.dob}. ${displayDob}`} style={[styles.date, errors.dateOfBirth ? styles.dropWrong : null]}>
                    <AppText variant="reading" style={styles.flex}>{displayDob || ' '}</AppText>
                    <Icon name="calendar-month-outline" size={22} color={colors.ink.accent} />
                  </Pressable>
                </FormGroup>
                <FormGroup label={copy.gender}>
                  <Choices options={genders} value={formData.gender} onChange={(gender) => setFormData((current) => ({ ...current, gender }))} />
                </FormGroup>
                <FormGroup label={copy.nationality}>
                  <Choices options={{ Indian: copy.indian, International: copy.international }} value={isIndian ? 'Indian' : 'International'} onChange={setNationalityMode} />
                </FormGroup>
                {isIndian ? null : input('nationality', copy.nationality, { autoCapitalize: 'words' })}
                {input('mobileNumber', copy.mobile, { digits: 10 })}
                {input('whatsappNumber', `${copy.whatsapp} (${t('common.optional')})`, { digits: 10 })}
                {input('email', copy.email, { keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false, autoComplete: 'email' })}
              </>
            ) : null}
            {step === 1 ? (
              <>
                {input('spiritualIntent', copy.spiritualIntent, { multiline: true })}
                {input('spiritualPath', `${copy.spiritualPath} (${t('common.optional')})`, { multiline: true })}
                {input('previousDiksha', `${copy.previousDiksha} (${t('common.optional')})`, { multiline: true })}
              </>
            ) : null}
            {step === 2 ? (
              <>
                {isIndian ? input('aadhaarNumber', copy.aadhaar, { digits: 12 }) : input('passportNumber', copy.passport, { autoCapitalize: 'characters', maxLength: 20 })}
                {isIndian ? upload('aadhaarDocument', copy.aadhaarDocument) : upload('passportDocument', copy.passportDocument)}
                {upload('recentPhoto', `${copy.recentPhoto} (${t('common.optional')})`)}
              </>
            ) : null}
          </FormBody>
          {showDatePicker && Platform.OS === 'ios' ? (
            <Modal transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
              <Pressable style={styles.shade} onPress={() => setShowDatePicker(false)}>
                <View style={styles.sheet}>
                  <DateTimePicker value={pickerValue} mode="date" display="spinner" maximumDate={maxDob} minimumDate={minDob} onChange={(_event, selected) => { if (selected) updateField('dateOfBirth', formatDob(selected)); }} />
                  <PlainButton label={t('common.ok')} onPress={() => setShowDatePicker(false)} />
                </View>
              </Pressable>
            </Modal>
          ) : null}
          {showDatePicker && Platform.OS !== 'ios' ? (
            <DateTimePicker value={pickerValue} mode="date" display="calendar" maximumDate={maxDob} minimumDate={minDob} onChange={handleDateChange} />
          ) : null}
        </FullPage>
      ) : null}
    </PhotoPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    pad: { paddingHorizontal: 20 },
    centered: { textAlign: 'center' },
    note: { marginTop: 12 },
    band: { marginTop: 36, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 14, backgroundColor: colors.primary.deepRed, gap: 8 },
    steps: { paddingHorizontal: 20, gap: 14 },
    stepRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    stepMark: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary.brand },
    after: { marginHorizontal: 20, marginTop: 30 },
    ask: { marginTop: 28 },
    progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: 8 },
    bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surface.line },
    barOn: { backgroundColor: colors.ink.accent },
    stepTitle: { marginTop: 8 },
    date: { minHeight: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.ink.muted, backgroundColor: colors.surface.card },
    drop: { alignItems: 'center', gap: 4, padding: 20, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.ink.muted, backgroundColor: colors.surface.sunken },
    dropWrong: { borderColor: colors.ink.accent, borderWidth: 2 },
    chosen: { flexDirection: 'row', gap: 14, alignItems: 'center' },
    preview: { width: 112, height: 112, borderRadius: 16, backgroundColor: colors.surface.sunken },
    chosenActions: { flex: 1, gap: 8 },
    shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,6,4,0.5)' },
    sheet: { padding: 20, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.surface.card },
  });
