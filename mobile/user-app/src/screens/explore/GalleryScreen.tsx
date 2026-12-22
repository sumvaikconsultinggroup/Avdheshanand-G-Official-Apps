import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useRoute } from '@react-navigation/native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../components/common';
import { sized } from '../home/useHomeData';
import { DetailScreen, useRecord } from './DetailScreen';
import { PhotoGroup } from './LibraryCards';
import type { LibraryItem } from './useLibrary';

export function GalleryScreen() {
  const imageId = useRoute<any>().params?.imageId as string | undefined;
  const { t } = useTranslation();
  const { data, status, retry, refresh, refreshing } = useRecord<LibraryItem[]>('/glimpse');
  const [viewing, setViewing] = useState<number | null>(null);

  const photos = useMemo(() => data ?? [], [data]);
  const groups = useMemo(
    () => Array.from({ length: Math.ceil(photos.length / 3) }, (_, i) => photos.slice(i * 3, i * 3 + 3)),
    [photos],
  );

  // Explore links to one photo: open the viewer on it once the list is here, and only once.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !imageId || photos.length === 0) return;
    opened.current = true;
    const index = photos.findIndex((photo) => photo._id === imageId);
    if (index >= 0) setViewing(index);
  }, [imageId, photos]);

  return (
    <>
      <DetailScreen
        status={status}
        onRetry={retry}
        missingText={t('details.gallery.empty')}
        title={t('details.gallery.title')}
        refreshing={refreshing}
        onRefresh={refresh}
        items={groups}
        itemKey={(group) => group[0]._id}
        renderItem={(group, i) => (
          <PhotoGroup items={group} flip={i % 2 === 1 && group.length === 3} onOpen={(photo) => setViewing(photos.indexOf(photo))} />
        )}
      >
        <AppText tone="muted" style={styles.count}>
          {photos.length > 0 ? t('details.gallery.sacredImagesCount', { count: photos.length }) : t('details.gallery.empty')}
        </AppText>
      </DetailScreen>
      {viewing !== null ? <PhotoViewer photos={photos} start={viewing} onClose={() => setViewing(null)} /> : null}
    </>
  );
}

/** Full-screen photos: swipe, or use the arrows. */
function PhotoViewer({ photos, start, onClose }: { photos: LibraryItem[]; start: number; onClose: () => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const list = useRef<FlatList<LibraryItem>>(null);
  const [index, setIndex] = useState(start);

  const go = (next: number) => {
    list.current?.scrollToIndex({ index: next, animated: !reduceMotion });
    setIndex(next);
  };
  const arrow = (icon: 'chevron-left' | 'chevron-right', label: string, next: number) => {
    const disabled = next < 0 || next >= photos.length;
    return (
      <Pressable
        onPress={() => go(next)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: true, radius: 26 }}
        style={[styles.control, disabled && styles.disabled]}
      >
        <Icon name={icon} size={34} color="#FFFFFF" />
      </Pressable>
    );
  };

  return (
    <Modal visible transparent={false} animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <StatusBar style="light" />
      <View style={styles.viewer}>
        <FlatList
          ref={list}
          data={photos}
          keyExtractor={(photo) => photo._id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={start}
          initialNumToRender={1}
          windowSize={3}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <View style={{ width, height }}>
              <ActivityIndicator color="#FFFFFF" style={StyleSheet.absoluteFill} />
              {item.image ? (
                <Image
                  source={{ uri: sized(item.image, 1440) }}
                  style={StyleSheet.absoluteFill}
                  contentFit="contain"
                  transition={200}
                  accessibilityLabel={t('explore.gallery')}
                />
              ) : null}
            </View>
          )}
        />
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('details.gallery.close')}
          style={[styles.control, styles.close, { top: insets.top + 6 }]}
        >
          <Icon name="close" size={26} color="#FFFFFF" />
        </Pressable>
        <View style={[styles.pager, { bottom: insets.bottom + 16 }]}>
          {arrow('chevron-left', t('details.gallery.previous'), index - 1)}
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${index + 1} / ${photos.length}`} style={styles.position}>
            <AppText variant="title" color="#FFFFFF">{`${index + 1} / ${photos.length}`}</AppText>
          </View>
          {arrow('chevron-right', t('details.gallery.next'), index + 1)}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  count: { marginHorizontal: 20, marginTop: 2, marginBottom: 16 },
  viewer: { flex: 1, backgroundColor: '#120605' },
  control: {
    width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(26,10,8,0.82)',
  },
  disabled: { opacity: 0.35 },
  close: { position: 'absolute', left: 8 },
  pager: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  position: { minWidth: 72, alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'rgba(26,10,8,0.82)' },
});
