import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { photos } from '../../components/common';
import { useOnboarding } from '../../context/OnboardingContext';
import { registerAndSyncPushToken } from '../../services/notifications';
import { PermissionPage } from './PermissionPage';

export function OnboardingNotificationsScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { updateState } = useOnboarding();
  const [busy, setBusy] = useState(false);

  const allow = async () => {
    setBusy(true);
    try {
      const token = await registerAndSyncPushToken();
      await updateState({ notificationsPrompted: true, notificationsEnabled: !!token });
    } finally {
      setBusy(false);
      navigation.navigate('OnboardingLocation');
    }
  };
  const later = async () => {
    await updateState({ notificationsPrompted: true, notificationsEnabled: false });
    navigation.navigate('OnboardingLocation');
  };

  return (
    <PermissionPage
      photo={photos.bell}
      title={t('onboarding.notificationsTitle')}
      text={t('onboarding.notificationsSubtitle')}
      brings={[
        { icon: 'weather-sunset-up', text: t('onboarding.notificationsBenefits.panchang') },
        { icon: 'calendar-clock', text: t('onboarding.notificationsBenefits.schedule') },
        { icon: 'account-voice', text: t('onboarding.notificationsBenefits.satsang') },
      ]}
      allow={t('onboarding.enableNotifications')}
      later={t('onboarding.maybeLater')}
      busy={busy}
      onAllow={allow}
      onLater={later}
    />
  );
}
