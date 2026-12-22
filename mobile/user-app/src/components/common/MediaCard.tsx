import React, { useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { borderRadius, spacing } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { DetailSheet } from './DetailSheet';
import { sceneFor, type SceneKey } from './sceneImages';

export function MediaCard({
  title,
  subtitle,
  meta,
  imageUri,
  scene = 'temple',
  actionLabel,
  onAction,
  fill = false,
  detail,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  imageUri?: string;
  scene?: SceneKey;
  actionLabel?: string;
  onAction?: () => void;
  /** Stretch to the parent height and keep title and subtitle to two lines. */
  fill?: boolean;
  /** Extra paragraph shown in the sheet under the short subtitle. */
  detail?: string;
}) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const [open, setOpen] = useState(false);
  const image = imageUri || sceneFor(scene);

  const press = (to: number) => {
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  };

  return (
    <>
      <Animated.View style={[{ transform: [{ scale }] }, fill && styles.fill]}>
        <Pressable
          onPress={() => setOpen(true)}
          onPressIn={() => press(0.98)}
          onPressOut={() => press(1)}
          accessibilityRole="button"
          accessibilityLabel={title}
          style={[styles.card, fill && styles.fill, { backgroundColor: colors.background.warmWhite, borderColor: colors.border.gold }]}
        >
          <Image source={{ uri: image }} style={[styles.image, fill && styles.fillImage]} accessibilityIgnoresInvertColors />
          <View style={[styles.copy, fill && styles.fillCopy]}>
            {meta ? <Text style={[styles.meta, { color: colors.primary.brand }]}>{meta}</Text> : null}
            <Text style={[styles.title, { color: colors.text.primary }]} numberOfLines={fill ? 2 : undefined}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: colors.text.secondary }]} numberOfLines={2}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
      <DetailSheet
        visible={open}
        title={title}
        body={detail ? `${subtitle ?? ''}\n\n${detail}` : subtitle}
        meta={meta}
        image={image}
        actionLabel={actionLabel}
        onAction={
          onAction
            ? () => {
                setOpen(false);
                onAction();
              }
            : undefined
        }
        onClose={() => setOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { borderRadius: borderRadius.lg, borderWidth: 1, overflow: 'hidden' },
  image: { width: '100%', height: 148 },
  fillImage: { height: 112 },
  copy: { padding: spacing.md, gap: 4 },
  fillCopy: { flex: 1 },
  meta: { fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  subtitle: { fontSize: 15, lineHeight: 22 },
});
