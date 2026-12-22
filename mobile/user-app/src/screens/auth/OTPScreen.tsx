import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, FormProblem, photos } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';
import { AuthPage, TextLink } from './AuthPage';

const LENGTH = 6;

export function OTPScreen({ navigation, route }: any) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const email = route?.params?.email || '';
  const purpose = route?.params?.purpose || 'register';
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(30);
  const [focused, setFocused] = useState(true);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { verifyOtp, generateOtp } = useAuth();
  const { t } = useTranslation();

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async () => {
    if (code.length !== LENGTH) {
      setProblem(t('auth.otp.errors.enterCompleteCode'));
      return;
    }
    setProblem('');
    setLoading(true);
    try {
      await verifyOtp(email, code);
      Alert.alert(t('auth.otp.successTitle'), t('auth.otp.successMessage'), [
        { text: t('common.ok'), onPress: () => (purpose === 'reset' ? navigation.navigate('ResetPassword', { email }) : navigation.navigate('Login')) },
      ]);
    } catch (error: any) {
      setProblem(error.response?.data?.message || t('auth.otp.errors.invalidOtp'));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await generateOtp(email);
      setWait(30);
      setCode('');
      setProblem('');
      Alert.alert(t('auth.otp.successTitle'), t('auth.otp.newOtpSent'));
    } catch (error: any) {
      setProblem(error.response?.data?.message || t('auth.otp.errors.resendFailed'));
    }
  };

  return (
    <AuthPage title={t('auth.otpTitle')} lead={`${t('auth.otp.sentCodeTo')} ${email || t('auth.otp.yourEmail')}`} photo={photos.lotusWater} focus="bottom">
      <AppText variant="title" style={styles.label}>{t('auth.otp.enterCode')}</AppText>
      {/* One real field under six drawn boxes, so pasting and autofill work. */}
      <Pressable onPress={() => input.current?.focus()} accessible={false}>
        <View style={styles.boxes} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length: LENGTH }, (_, i) => (
            <View key={i} style={[styles.box, focused && i === Math.min(code.length, LENGTH - 1) && styles.current]}>
              <AppText variant="heading">{code[i] ?? ' '}</AppText>
            </View>
          ))}
        </View>
        <TextInput
          ref={input}
          autoFocus
          value={code}
          onChangeText={(value) => { setCode(value.replace(/\D/g, '').slice(0, LENGTH)); setProblem(''); }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={LENGTH}
          caretHidden
          accessibilityLabel={t('auth.otp.enterCode')}
          style={styles.field}
        />
      </Pressable>
      {problem ? <FormProblem text={problem} /> : null}
      <ActionButton label={t('auth.verifyOtp')} onPress={verify} busy={loading} />
      {wait > 0
        ? <AppText tone="muted" style={styles.wait}>{`${t('auth.otp.didNotReceiveCode')} ${t('auth.otp.resendIn', { seconds: wait })}`}</AppText>
        : <TextLink before={t('auth.otp.didNotReceiveCode')} label={t('auth.resendOtp')} onPress={resend} />}
      <TextLink label={t('auth.backToLogin')} onPress={() => navigation.navigate('Login')} />
    </AuthPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    label: { marginTop: 22, marginBottom: 10 },
    boxes: { flexDirection: 'row', gap: 8 },
    box: {
      flex: 1, minHeight: 60, borderRadius: 14, borderWidth: 1, borderColor: colors.ink.muted, backgroundColor: colors.surface.card,
      alignItems: 'center', justifyContent: 'center',
    },
    current: { borderColor: colors.ink.accent, borderWidth: 2 },
    field: { ...StyleSheet.absoluteFill, opacity: 0.02, color: 'transparent' },
    wait: { textAlign: 'center', minHeight: 48, marginTop: 18 },
  });
