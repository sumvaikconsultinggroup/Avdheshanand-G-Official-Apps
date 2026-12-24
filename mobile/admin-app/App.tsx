import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { IBMPlexSansDevanagari_400Regular } from '@expo-google-fonts/ibm-plex-sans-devanagari/400Regular';
import { IBMPlexSansDevanagari_500Medium } from '@expo-google-fonts/ibm-plex-sans-devanagari/500Medium';
import { IBMPlexSansDevanagari_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-devanagari/600SemiBold';
import { IBMPlexSansDevanagari_700Bold } from '@expo-google-fonts/ibm-plex-sans-devanagari/700Bold';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { PermissionProvider } from './src/context/PermissionContext';
import { InboxProvider } from './src/context/InboxContext';
import { ConfirmHost, ToastHost } from './src/components/ui';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SplashScreen } from './src/screens/SplashScreen';
import { colors } from './src/theme';
import { I18nProvider } from './src/i18n/I18nProvider';
import { AdminNotificationBootstrap } from './src/components/common/AdminNotificationBootstrap';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary.saffron,
    secondary: colors.primary.maroon,
    tertiary: colors.gold.main,
    surface: colors.background.warmWhite,
    background: colors.background.parchment,
    outline: colors.border.field,
    onSurface: colors.text.primary,
    onSurfaceVariant: colors.text.secondary,
    error: colors.status.error,
  },
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [fontsLoaded, fontError] = useFonts({ ...MaterialCommunityIcons.font, IBMPlexSansDevanagari_400Regular, IBMPlexSansDevanagari_500Medium, IBMPlexSansDevanagari_600SemiBold, IBMPlexSansDevanagari_700Bold });

  // The phone's own launch screen stays up until the letters and icons are ready. If they never load, the app still opens.
  if (!fontsLoaded && !fontError) return null;
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <I18nProvider>
          <AuthProvider>
            <PermissionProvider>
              <StatusBar style="dark" />
              <AdminNotificationBootstrap />
              <InboxProvider>
                <AppNavigator />
                <ToastHost />
                <ConfirmHost />
              </InboxProvider>
            </PermissionProvider>
          </AuthProvider>
        </I18nProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
