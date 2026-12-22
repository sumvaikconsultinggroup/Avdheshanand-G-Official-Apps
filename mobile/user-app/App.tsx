import './src/i18n';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Yrsa_600SemiBold } from '@expo-google-fonts/yrsa/600SemiBold';
import { Lato_400Regular } from '@expo-google-fonts/lato/400Regular';
import { Lato_700Bold } from '@expo-google-fonts/lato/700Bold';
import { TiroDevanagariHindi_400Regular } from '@expo-google-fonts/tiro-devanagari-hindi/400Regular';
import { PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { OnboardingProvider } from './src/context/OnboardingContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SplashScreen } from './src/screens/SplashScreen';
import { refreshPushTokenIfEnabled } from './src/services/notifications';
import { ErrorBoundary } from './src/components/common/ErrorBoundary';

function ThemedApp() {
  const { colors, isDark } = useTheme();

  // If the user previously enabled notifications, silently refresh the Expo
  // token (it can rotate between launches) and re-sync it to the backend so the
  // device stays reachable by dashboard broadcasts. Never prompts.
  useEffect(() => {
    refreshPushTokenIfEnabled();
  }, []);

  const paperTheme = {
    ...(isDark ? MD3DarkTheme : MD3LightTheme),
    colors: {
      ...(isDark ? MD3DarkTheme : MD3LightTheme).colors,
      primary: colors.primary.brand,
      secondary: colors.primary.maroon,
      tertiary: colors.gold.main,
      surface: colors.surface.card,
      background: colors.surface.page,
      onSurface: colors.ink.strong,
    },
  };

  return (
    <PaperProvider theme={paperTheme}>
      <AuthProvider>
        <OnboardingProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <ErrorBoundary>
            <AppNavigator />
          </ErrorBoundary>
        </OnboardingProvider>
      </AuthProvider>
    </PaperProvider>
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [fontsLoaded, fontError] = useFonts({
    Yrsa_600SemiBold,
    Lato_400Regular,
    Lato_700Bold,
    TiroDevanagariHindi_400Regular,
  });

  // A font failure must not block the app; text falls back to system faces.
  if (showSplash || (!fontsLoaded && !fontError)) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
