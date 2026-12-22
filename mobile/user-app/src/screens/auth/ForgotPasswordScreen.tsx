import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField, isEmail, photos } from '../../components/common';
import api from '../../services/api';
import { ActionButton } from '../explore/DetailScreen';
import { AuthPage, TextLink } from './AuthPage';

export function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const submit = async () => {
    const address = email.trim();
    if (!isEmail(address)) {
      setError(t(address ? 'auth.forgot.errors.invalidEmail' : 'auth.forgot.errors.enterEmail'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/user/generate-otp', { email: address });
      navigation.navigate('OTPVerification', { email: address, purpose: 'reset' });
    } catch (failure: any) {
      setError(failure.response?.data?.message || t('auth.forgot.errors.sendFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title={t('auth.forgot.title')} lead={t('auth.forgot.subtitle')} photo={photos.bell}>
      <FormField
        label={t('auth.forgot.emailAddress')} value={email} error={error} onChangeText={(value) => { setEmail(value); setError(''); }}
        keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" returnKeyType="send" onSubmitEditing={submit}
      />
      <ActionButton label={t('auth.sendCode')} onPress={submit} busy={loading} />
      <TextLink label={t('auth.backToLogin')} onPress={() => navigation.navigate('Login')} />
    </AuthPage>
  );
}
