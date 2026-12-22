import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FormProblem, PasswordField, photos } from '../../components/common';
import api from '../../services/api';
import { ActionButton } from '../explore/DetailScreen';
import { AuthPage, TextLink } from './AuthPage';

export function ResetPasswordScreen({ navigation, route }: any) {
  const email = route?.params?.email || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const submit = async () => {
    const wrong: typeof errors = {};
    if (password.trim().length < 8) wrong.password = t('auth.reset.errors.passwordMin');
    else if (password !== confirm) wrong.confirm = t('auth.registerFlow.errors.passwordMismatch');
    setErrors(wrong);
    setProblem('');
    if (Object.keys(wrong).length > 0) return;
    setLoading(true);
    try {
      await api.post('/user/reset-password', { email, newPassword: password });
      Alert.alert(t('auth.reset.successTitle'), t('auth.reset.successMessage'), [{ text: t('common.ok'), onPress: () => navigation.navigate('Login') }]);
    } catch (error: any) {
      setProblem(error.response?.data?.message || t('auth.reset.failedMessage'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title={t('auth.reset.title')} lead={t('auth.reset.forAccount', { account: email || t('auth.reset.yourAccount') })} photo={photos.himalaya}>
      <PasswordField label={t('auth.reset.newPassword')} value={password} error={errors.password} onChangeText={(v) => { setPassword(v); setErrors({}); }} autoComplete="new-password" />
      <PasswordField label={t('auth.reset.confirmNewPassword')} value={confirm} error={errors.confirm} onChangeText={(v) => { setConfirm(v); setErrors({}); }} autoComplete="new-password" />
      {problem ? <FormProblem text={problem} /> : null}
      <ActionButton label={t('auth.reset.updatePassword')} onPress={submit} busy={loading} />
      <TextLink label={t('auth.backToLogin')} onPress={() => navigation.navigate('Login')} />
    </AuthPage>
  );
}
