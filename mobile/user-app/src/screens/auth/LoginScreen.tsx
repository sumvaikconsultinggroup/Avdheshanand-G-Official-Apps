import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormField, FormProblem, PasswordField, photos } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import { ActionButton } from '../explore/DetailScreen';
import { AuthPage, GoogleChoice, TextLink } from './AuthPage';

export function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, googleLogin } = useAuth();
  const { t } = useTranslation();

  // Clears the sign-in page and any onboarding pages beneath it.
  const enter = () => navigation.reset({ index: 0, routes: [{ name: 'Main' }] });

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
    if (!email.trim() || !password.trim()) {
      setProblem(t('auth.errors.fillAllFields'));
      return;
    }
    setProblem('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      enter();
    } catch (error: any) {
      const unreachable = error?.isApiUnavailable || !error?.response;
      setProblem(error?.response?.data?.message || t(unreachable ? 'common.networkError' : 'auth.errors.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage title={t('auth.welcomeBack')} lead={t('auth.spiritualGreeting')} photo={photos.diyaHands} focus="bottom">
      <FormField label={t('auth.email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" returnKeyType="next" />
      <PasswordField label={t('auth.password')} value={password} onChangeText={setPassword} autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} />
      <TextLink label={t('auth.forgotPassword')} onPress={() => navigation.navigate('ForgotPassword')} align="flex-start" />
      {problem ? <FormProblem text={problem} /> : null}
      <ActionButton label={t('auth.signIn')} onPress={submit} busy={loading} />
      <GoogleChoice onPress={googleSignIn} busy={googleLoading} unavailable={unavailableInExpoGo} />
      <TextLink before={t('auth.noAccount')} label={t('auth.register')} onPress={() => navigation.navigate('Register')} />
      <TextLink label={t('auth.browseWithoutSignIn')} onPress={() => navigation.navigate('Main')} />
    </AuthPage>
  );
}
