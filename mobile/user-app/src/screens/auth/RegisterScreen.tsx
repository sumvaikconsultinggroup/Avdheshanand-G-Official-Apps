import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField, FormProblem, isEmail, PasswordField, photos } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import { ActionButton } from '../explore/DetailScreen';
import { AuthPage, GoogleChoice, TextLink } from './AuthPage';

type Field = 'name' | 'email' | 'phone' | 'password' | 'confirm';

export function RegisterScreen({ navigation }: any) {
  const [form, setForm] = useState<Record<Field, string>>({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { register, googleLogin } = useAuth();
  const { t } = useTranslation();

  const enter = () => navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  const field = (key: Field) => ({
    value: form[key],
    error: errors[key],
    onChangeText: (value: string) => {
      setForm((now) => ({ ...now, [key]: value }));
      setErrors((now) => ({ ...now, [key]: undefined }));
    },
  });

  const { signIn: googleSignIn, unavailableInExpoGo } = useGoogleSignIn(
    async (idToken) => {
      setGoogleLoading(true);
      try {
        await googleLogin(idToken);
        enter();
      } catch (error: any) {
        setProblem(error?.response?.data?.message || t('common.networkError'));
      } finally {
        setGoogleLoading(false);
      }
    },
    setProblem
  );

  const submit = async () => {
    const wrong: typeof errors = {};
    if (!form.name.trim()) wrong.name = t('contact.errors.nameRequired');
    if (!form.email.trim()) wrong.email = t('contact.errors.emailRequired');
    else if (!isEmail(form.email)) wrong.email = t('contact.errors.emailValid');
    if (form.password.trim().length < 8) wrong.password = t('auth.registerFlow.errors.passwordMin');
    else if (form.password !== form.confirm) wrong.confirm = t('auth.registerFlow.errors.passwordMismatch');
    setErrors(wrong);
    if (Object.keys(wrong).length > 0) {
      setProblem(t('auth.registerFlow.errors.fillRequired'));
      return;
    }
    setProblem('');
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: form.phone.trim() || undefined });
      enter();
    } catch (error: any) {
      const unreachable = error?.isApiUnavailable || !error?.response;
      setProblem(error?.response?.data?.message || t(unreachable ? 'common.networkError' : 'auth.registerFlow.errors.failedMessage'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title={t('auth.createAccount')} lead={t('auth.registerFlow.subtitle')} photo={photos.lotus}>
      <FormField label={t('auth.fullName')} {...field('name')} autoCapitalize="words" autoComplete="name" />
      <FormField label={t('auth.email')} {...field('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
      <FormField label={t('auth.registerFlow.phoneOptional')} {...field('phone')} keyboardType="phone-pad" autoComplete="tel" />
      <PasswordField label={t('auth.password')} {...field('password')} autoComplete="new-password" />
      <PasswordField label={t('auth.confirmPassword')} {...field('confirm')} autoComplete="new-password" />
      {problem ? <FormProblem text={problem} /> : null}
      <ActionButton label={t('auth.createAccount')} onPress={submit} busy={loading} />
      <GoogleChoice onPress={googleSignIn} busy={googleLoading} unavailable={unavailableInExpoGo} />
      <TextLink before={t('auth.alreadyHaveAccount')} label={t('auth.signIn')} onPress={() => navigation.navigate('Login')} />
    </AuthPage>
  );
}
