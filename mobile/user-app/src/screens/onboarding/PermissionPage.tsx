import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, LiveIcon, RiseIn } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';
import { TextLink } from '../auth/AuthPage';

type IconName = React.ComponentProps<typeof Icon>['name'];

/** One request of the phone, shown as what it brings, with "not now" always beside it. */
export function PermissionPage({ photo, title, text, brings, allow, later, busy, onAllow, onLater }: {
  photo: ImageProps['source']; title: string; text: string; brings: { icon: IconName; text: string }[];
  allow: string; later: string; busy: boolean; onAllow: () => void; onLater: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const page = colors.surface.page;
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.photo, { height: width * 0.98 }]}>
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          <LinearGradient colors={['rgba(20,6,4,0.45)', 'rgba(20,6,4,0)']} style={[styles.shade, { height: insets.top + 50 }]} />
          <LinearGradient colors={[`${page}00`, `${page}B3`, page]} locations={[0, 0.6, 1]} style={styles.melt} />
        </View>
        {/* The slips overlap the photo, the way they will arrive on the phone. */}
        <View style={styles.slips}>
          {brings.map((item, i) => (
            <RiseIn key={item.text} delay={120 + i * 110}>
              <View style={styles.slip}>
                <View style={styles.badge}><LiveIcon name={item.icon} size={20} color="#FFFFFF" /></View>
                <AppText variant="title" style={styles.flex}>{item.text}</AppText>
              </View>
            </RiseIn>
          ))}
        </View>
        <View style={styles.copy}>
          <AppText variant="display" accessibilityRole="header">{title}</AppText>
          <AppText variant="reading" tone="muted">{text}</AppText>
        </View>
      </ScrollView>
      <View style={[styles.foot, { paddingBottom: insets.bottom + 8 }]}>
        <ActionButton label={allow} onPress={onAllow} busy={busy} />
        <TextLink label={later} onPress={() => { if (!busy) onLater(); }} />
      </View>
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    content: { paddingBottom: 16 },
    photo: { overflow: 'hidden', backgroundColor: colors.surface.sunken },
    shade: { position: 'absolute', left: 0, right: 0, top: 0 },
    melt: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '40%' },
    slips: { marginTop: -120, paddingHorizontal: 20, gap: 10 },
    slip: {
      flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 64, borderRadius: 18,
      backgroundColor: colors.surface.card, elevation: 3, shadowColor: '#2A1512', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
    },
    badge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary.brand },
    copy: { paddingHorizontal: 20, marginTop: 28, gap: 10 },
    foot: { paddingHorizontal: 20 },
  });
