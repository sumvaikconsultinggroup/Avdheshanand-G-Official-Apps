import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, LayoutChangeEvent, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { borderRadius, colors, spacing, tints, typography } from '../../theme';
import { IconButton } from './buttons';
import { confirm, ConfirmHost } from './feedback';

/** Lets the first field in error bring itself into view. */
export const SheetScrollContext = createContext<{ body: React.RefObject<React.ComponentRef<typeof View> | null>; showError: (y: number) => void; attempt: number } | null>(null);

/**
 * How much of a view the keyboard covers. Some Android windows shrink for the keyboard and
 * some do not, so this compares the view's real bottom edge with the keyboard's top edge.
 */
export function useKeyboardCover() {
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      // Floating and handwriting toolbars report a sliver of height; only a docked keyboard counts.
      setKeyboardTop(e.endCoordinates.height > 120 ? e.endCoordinates.screenY : null),
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardTop(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return {
    open: keyboardTop !== null,
    cover: keyboardTop === null || !bottom ? 0 : Math.max(0, bottom - keyboardTop),
    onLayout: (e: LayoutChangeEvent) => (e.currentTarget as React.ComponentRef<typeof View>).measure((_x, _y, _w, height, _pageX, pageY) => setBottom(pageY + height)),
  };
}

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  /** Something typed here has not been saved. Closing will ask first. */
  dirty?: boolean;
  /** Work is in flight, so the sheet must not close. */
  busy?: boolean;
  /** Why the last attempt failed, shown right above the buttons. */
  error?: string | null;
  /** Counts save attempts, so each one can scroll to the first problem. */
  attempt?: number;
  /** One line above the buttons, such as where this will appear. */
  note?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** The one full-screen surface for every form and every person's details. */
export function Sheet({ visible, title, onClose, dirty, busy, error, attempt = 0, note, footer, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardCover();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const body = useRef<React.ComponentRef<typeof View>>(null);
  const pending = useRef<number | null>(null);
  const [scrolled, setScrolled] = useState(false);

  const close = useCallback(async () => {
    if (busy) return;
    if (dirty) {
      Keyboard.dismiss();
      const leave = await confirm({
        title: 'Leave without saving?',
        message: 'What you typed here will be lost.',
        confirmLabel: 'Leave',
        cancelLabel: 'Keep editing',
        destructive: true,
      });
      if (!leave) return;
    }
    onClose();
  }, [busy, dirty, onClose]);

  const context = useMemo(
    () => ({
      body,
      attempt,
      showError: (y: number) => {
        // Several fields can report in the same moment; the topmost one wins.
        if (pending.current === null) {
          setTimeout(() => {
            scroll.current?.scrollTo({ y: Math.max(0, (pending.current ?? 0) - spacing.md), animated: true });
            pending.current = null;
          }, 60);
          pending.current = y;
        } else {
          pending.current = Math.min(pending.current, y);
        }
      },
    }),
    [attempt],
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <View onLayout={keyboard.onLayout} style={[styles.page, { paddingTop: insets.top, paddingBottom: keyboard.cover }]}>
        <View style={[styles.header, scrolled && styles.headerScrolled]}>
          <IconButton icon="close" label="Close" onPress={close} disabled={busy} />
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
        </View>
        <ScrollView
          ref={scroll}
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: footer ? spacing.lg : insets.bottom + spacing.lg }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          scrollEventThrottle={48}
          onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 4)}
        >
          <SheetScrollContext.Provider value={context}>
            <View ref={body} collapsable={false} style={styles.body}>
              {children}
            </View>
          </SheetScrollContext.Provider>
        </ScrollView>
        {footer || error ? (
          <View style={[styles.footer, { paddingBottom: keyboard.open ? spacing.smd : insets.bottom + spacing.smd }]}>
            {error ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Icon name="alert-circle-outline" size={20} color={colors.status.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : note && !keyboard.open ? (
              <Text style={styles.note}>{note}</Text>
            ) : null}
            {footer ? <View style={styles.actions}>{footer}</View> : null}
          </View>
        ) : null}
      </View>
      <ConfirmHost />
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background.parchment },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs, minHeight: 60, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  headerScrolled: { borderBottomColor: colors.border.gold },
  title: { ...typography.title, flex: 1, color: colors.text.primary, paddingRight: spacing.md },
  scroll: { flex: 1 },
  body: { paddingHorizontal: spacing.page, paddingTop: spacing.smd, gap: 28 },
  footer: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.smd,
    gap: spacing.smd,
    borderTopWidth: 1,
    borderTopColor: colors.border.gold,
    backgroundColor: colors.background.warmWhite,
  },
  actions: { flexDirection: 'row', gap: spacing.smd },
  note: { ...typography.bodySm, color: colors.text.secondary },
  error: { flexDirection: 'row', gap: spacing.sm, padding: spacing.smd, borderRadius: borderRadius.md, backgroundColor: tints.error },
  errorText: { ...typography.label, flex: 1, color: colors.status.error },
});
