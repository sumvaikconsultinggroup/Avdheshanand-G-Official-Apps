import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, TextField, useKeyboardCover } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { borderRadius, colors, spacing, tints, typography } from '../../theme';
import { errorText } from '../../utils/format';

const PORTRAIT = require('../../../assets/images/swamiji-onboarding.jpg');

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState({ username: '', password: '' });
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const passwordBox = useRef<React.ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    const next = { username: username.trim() ? '' : 'Enter your username.', password: password.trim() ? '' : 'Enter your password.' };
    setMissing(next);
    setProblem('');
    if (next.username || next.password) return;
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (error: any) {
      setProblem(error?.response ? errorText(error, 'That username or password is not right.') : 'Could not reach the server. Check your internet connection.');
    } finally {
      setBusy(false);
    }
  };

  // While someone types, a plain band takes the photo's place, so both boxes and the button stay above the keyboard.
  const typing = useKeyboardCover().open;
  const photo = typing ? insets.top + 116 : Math.min(height * 0.46, 420);
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false} showsVerticalScrollIndicator={false}>
          <View style={[styles.top, { height: photo }]}>
            {typing ? null : (
              <>
                <Image source={PORTRAIT} style={styles.photo} contentFit="cover" contentPosition="top" accessibilityLabel="Swami Avdheshanand G" />
                <LinearGradient colors={['rgba(43,12,10,0)', 'rgba(43,12,10,0.8)']} style={styles.shade} />
              </>
            )}
            <View style={styles.photoText}>
              <Text style={styles.brand} accessibilityRole="header">
                Swami Avdheshanand G
              </Text>
              <Text style={styles.role}>Admin app for the ashram team</Text>
            </View>
          </View>

          <View style={[styles.form, { paddingBottom: insets.bottom + spacing.lg }]}>
            <TextField
              label="Username"
              value={username}
              onChange={(v) => {
                setUsername(v);
                setMissing((m) => ({ ...m, username: '' }));
              }}
              error={missing.username}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              keyboardType="email-address"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordBox.current?.focus()}
            />
            <TextField
              label="Password"
              inputRef={passwordBox}
              secure
              value={password}
              onChange={(v) => {
                setPassword(v);
                setMissing((m) => ({ ...m, password: '' }));
              }}
              error={missing.password}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              returnKeyType="go"
              onSubmitEditing={submit}
            />
            {problem ? (
              <View style={styles.problem} accessibilityLiveRegion="polite">
                <Icon name="alert-circle-outline" size={20} color={colors.status.error} />
                <Text style={styles.problemText}>{problem}</Text>
              </View>
            ) : null}
            <Button title="Sign in" onPress={submit} loading={busy} style={styles.go} />
            <Text style={styles.help}>Forgot your password? Ask the person who manages the team.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background.parchment },
  content: { flexGrow: 1 },
  top: { backgroundColor: colors.primary.deepRed },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  photoText: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg + 20 },
  brand: { ...typography.hero, color: colors.text.white },
  role: { ...typography.body, color: '#F7E6DE' },
  form: {
    flexGrow: 1,
    marginTop: -20,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    gap: 20,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    backgroundColor: colors.background.parchment,
  },
  problem: { flexDirection: 'row', gap: spacing.sm, padding: spacing.smd, borderRadius: borderRadius.md, backgroundColor: tints.error },
  problemText: { ...typography.label, flex: 1, color: colors.status.error },
  go: { marginTop: spacing.xs },
  help: { ...typography.bodySm, color: colors.text.secondary, textAlign: 'center' },
});
