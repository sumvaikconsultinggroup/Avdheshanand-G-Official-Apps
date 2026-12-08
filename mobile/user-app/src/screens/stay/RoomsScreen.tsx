import React, { useCallback, useMemo, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import { spacing, borderRadius, type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';

type Room = {
  _id?: string;
  name?: string;
  place?: string;
  price?: number;
  occupancy?: number;
  available?: boolean;
  isBooked?: boolean;
  isDeleted?: boolean;
  description?: string;
  images?: string[];
};

export function RoomsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const navigation = useNavigation();
  const { t } = useTranslation();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/roombooking');
      const data = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setRooms((data as Room[]).filter((room) => room.isDeleted !== true));
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Icon name="arrow-left" size={22} color={colors.text.primary} onPress={() => navigation.goBack()} />
        <Text style={styles.title}>{t('roomsScreen.title', 'Ashram stay')}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {loading ? <Text style={styles.muted}>{t('common.loading', 'Loading…')}</Text> : null}
        {!loading && rooms.length === 0 ? (
          <Text style={styles.muted}>{t('roomsScreen.empty', 'No rooms are listed right now.')}</Text>
        ) : null}
        {rooms.map((room) => {
          const image = room.images?.find((src) => typeof src === 'string' && src.startsWith('http'));
          const open = room.available !== false && room.isBooked !== true;
          return (
            <View key={room._id || room.name} style={styles.card}>
              {image ? <Image source={{ uri: image }} style={styles.image} /> : null}
              <Text style={styles.name}>{room.name || 'Room'}</Text>
              {room.place ? <Text style={styles.meta}>{room.place}</Text> : null}
              <Text style={styles.meta}>
                {t('roomsScreen.occupancy', 'Occupancy')} {room.occupancy || 1} · ₹{room.price || 0}
              </Text>
              <Text style={[styles.badge, open ? styles.open : styles.closed]}>
                {open ? t('roomsScreen.available', 'Available') : t('roomsScreen.booked', 'Booked')}
              </Text>
              {room.description ? <Text style={styles.body}>{room.description}</Text> : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background.warmWhite },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    title: { fontSize: 22, fontWeight: '600', color: colors.text.primary },
    list: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
    card: {
      backgroundColor: colors.background.parchment,
      borderRadius: borderRadius.lg,
      padding: spacing.md,
      borderWidth: 1,
      borderColor: colors.border.gold,
      gap: spacing.xs,
    },
    image: { width: '100%', height: 160, borderRadius: borderRadius.md, marginBottom: spacing.sm },
    name: { fontSize: 18, fontWeight: '600', color: colors.text.primary },
    meta: { color: colors.text.secondary, fontSize: 14 },
    body: { color: colors.text.secondary, fontSize: 14, lineHeight: 20, marginTop: spacing.xs },
    badge: { alignSelf: 'flex-start', marginTop: spacing.xs, fontSize: 12, fontWeight: '600' },
    open: { color: '#1F7A4D' },
    closed: { color: colors.text.secondary },
    muted: { color: colors.text.secondary, textAlign: 'center', marginTop: spacing.lg },
  });
