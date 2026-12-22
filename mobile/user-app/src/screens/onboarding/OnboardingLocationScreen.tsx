import React, { useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { photos } from '../../components/common';
import { useOnboarding } from '../../context/OnboardingContext';
import { resyncPushTokenPreferences } from '../../services/notifications';
import { PermissionPage } from './PermissionPage';

const STORAGE_KEY_CITY = '@panchang_selected_city';

export function OnboardingLocationScreen() {
  const { t } = useTranslation();
  const { completeOnboarding } = useOnboarding();
  const [loading, setLoading] = useState(false);

  const handleUseLocation = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        await completeOnboarding({ locationPrompted: true, locationEnabled: false });
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });

      const place = reverseGeocode[0];
      const cityPayload = {
        _id: 'onboarding-gps',
        name: place?.city || place?.district || place?.region || 'Current Location',
        state: place?.region || '',
        country: place?.country || 'India',
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      };

      await AsyncStorage.setItem(STORAGE_KEY_CITY, JSON.stringify(cityPayload));
      // Push the just-chosen city to the backend so city-targeted broadcasts
      // reach this device (notifications are enabled before this step, so the
      // server still has the default city until now).
      await resyncPushTokenPreferences();
      await completeOnboarding({ locationPrompted: true, locationEnabled: true });
    } catch (error) {
      Alert.alert(t('onboarding.locationErrorTitle'), t('onboarding.locationErrorMessage'));
      await completeOnboarding({ locationPrompted: true, locationEnabled: false });
    } finally {
      setLoading(false);
    }
  };

  const handleLater = async () => {
    await completeOnboarding({ locationPrompted: true, locationEnabled: false });
  };

  return (
    <PermissionPage
      photo={photos.dawn}
      title={t('onboarding.locationTitle')}
      text={t('onboarding.locationSubtitle')}
      brings={[
        { icon: 'weather-sunset-up', text: t('onboarding.locationBenefits.panchang') },
        { icon: 'map-marker-radius-outline', text: t('onboarding.locationBenefits.city') },
      ]}
      allow={t('onboarding.useMyLocation')}
      later={t('onboarding.chooseLater')}
      busy={loading}
      onAllow={handleUseLocation}
      onLater={handleLater}
    />
  );
}
