import React, { useEffect, useMemo, useState } from 'react';
import { Alert, SectionList, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, BlankRows, FormField, FullPage, LinkRow, PlainButton } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { getPanchangCities } from '../../services/panchangApi';
import { ActionButton } from '../explore/DetailScreen';

export interface City {
  _id: string;
  name: string;
  state?: string;
  country: string;
  lat: number;
  lng: number;
  timezone?: string;
}

interface CityPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCity: (city: City) => void;
  onUseGPS: (lat: number, lng: number, cityName?: string, timezone?: string) => void;
}

export default function CityPickerModal({
  visible,
  onClose,
  onSelectCity,
  onUseGPS,
}: CityPickerModalProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      fetchCities();
      setSearch('');
    }
  }, [visible]);

  const fetchCities = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await getPanchangCities();
      const payload = Array.isArray(res)
        ? res
        : (
            res &&
            typeof res === 'object' &&
            'data' in (res as Record<string, unknown>) &&
            Array.isArray((res as { data?: unknown }).data)
          )
          ? ((res as { data?: City[] }).data || [])
          : [];
      setCities(
        payload.map((city, index) => ({
          ...city,
          _id:
            city._id ||
            `${city.name}-${city.state || city.country}-${city.lat}-${city.lng}-${index}`,
        })),
      );
    } catch (error) {
      if (error instanceof Error) {
        console.warn('Cities API unavailable:', error.message);
      }
      setCities([]);
      setFetchError(t('panchang.cityPicker.errors.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleUseGPS = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          t('panchang.cityPicker.permissionTitle'),
          t('panchang.cityPicker.permissionMessage'),
        );
        return;
      }
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = location.coords;

      // Resolve a human-readable place name and the device timezone so the
      // Panchang is computed for the user's real location/zone (not a default).
      let cityName: string | undefined;
      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        const place = places[0];
        cityName =
          place?.city || place?.subregion || place?.district || place?.region || undefined;
      } catch {
        // Reverse geocoding is best-effort; fall back to a generic label.
      }
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;

      onUseGPS(latitude, longitude, cityName, timezone);
      onClose();
    } catch (error) {
      Alert.alert(t('panchang.cityPicker.locationErrorTitle'), t('panchang.cityPicker.locationErrorMessage'));
    } finally {
      setGpsLoading(false);
    }
  };

  const sections = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    const found = cities.filter((city) => [city.name, city.state, city.country].some((text) => text?.toLowerCase().includes(wanted)));
    return [
      { title: t('panchang.cityPicker.indiaSection'), data: found.filter((city) => city.country === 'India') },
      { title: t('panchang.cityPicker.internationalSection'), data: found.filter((city) => city.country !== 'India') },
    ].filter((section) => section.data.length > 0);
  }, [cities, search, t]);

  if (!visible) return null;
  return (
    <FullPage title={t('panchang.cityPicker.title')} onClose={onClose}>
      <SectionList
        sections={sections}
        keyExtractor={(city) => city._id}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        ListHeaderComponent={
          <View style={styles.top}>
            <FormField label={t('panchang.cityPicker.searchPlaceholder')} value={search} onChangeText={setSearch} autoCorrect={false} />
            <PlainButton
              label={t(gpsLoading ? 'panchang.cityPicker.detectingLocation' : 'panchang.cityPicker.useMyLocation')}
              icon="crosshairs-gps" busy={gpsLoading} onPress={handleUseGPS} style={styles.gps}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? <BlankRows /> : (
            <View style={styles.pad}>
              <AppText variant="title">{fetchError ?? t('panchang.cityPicker.noCitiesFound')}</AppText>
              {fetchError ? <ActionButton label={t('common.tryAgain')} onPress={fetchCities} /> : null}
            </View>
          )
        }
        renderSectionHeader={({ section }) => (
          <View style={[styles.head, { backgroundColor: colors.surface.page }]}><AppText variant="heading" accessibilityRole="header">{section.title}</AppText></View>
        )}
        renderItem={({ item }) => (
          <View style={styles.pad}>
            <LinkRow title={item.name} detail={item.state ? `${item.state}, ${item.country}` : item.country} onPress={() => { onSelectCity(item); onClose(); }} />
          </View>
        )}
      />
    </FullPage>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  top: { paddingHorizontal: 20, paddingBottom: 4 },
  gps: { marginTop: 16 },
  head: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 4 },
});
