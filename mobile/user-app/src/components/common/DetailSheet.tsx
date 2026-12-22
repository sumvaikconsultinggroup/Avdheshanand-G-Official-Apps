import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { borderRadius, spacing } from '../../theme';
import { useTheme } from '../../context/ThemeContext';

export function DetailSheet({
  visible,
  title,
  body,
  meta,
  image,
  actionLabel,
  onAction,
  onClose,
}: {
  visible: boolean;
  title: string;
  body?: string;
  meta?: string;
  image?: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(28)).current;

  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    translateY.setValue(28);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY, visible]);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: height * 0.86,
              backgroundColor: colors.background.warmWhite,
              borderColor: colors.border.gold,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              opacity,
              transform: [{ translateY }],
            },
          ]}
        >
          {image ? <Image source={{ uri: image }} style={styles.image} accessibilityIgnoresInvertColors /> : null}
          <View style={styles.copy}>
            <Text style={[styles.title, { color: colors.text.primary }]}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
              <Icon name="close" size={20} color={colors.text.primary} />
            </TouchableOpacity>
            {meta ? <Text style={[styles.meta, { color: colors.text.secondary }]}>{meta}</Text> : null}
            {body ? <Text style={[styles.body, { color: colors.text.secondary }]}>{body}</Text> : null}
            {actionLabel && onAction ? (
              <TouchableOpacity
                style={[styles.action, { backgroundColor: colors.primary.brand }]}
                onPress={onAction}
                accessibilityRole="button"
              >
                <Text style={[styles.actionText, { color: colors.text.white }]}>{actionLabel}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(47, 21, 5, 0.46)' },
  sheet: { borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, borderWidth: 1, overflow: 'hidden' },
  image: { width: '100%', height: 210 },
  copy: { padding: spacing.lg, position: 'relative' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', paddingRight: 48 },
  close: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  body: { fontSize: 16, lineHeight: 24, marginTop: 4 },
  action: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  actionText: { fontSize: 16, fontWeight: '700' },
});
