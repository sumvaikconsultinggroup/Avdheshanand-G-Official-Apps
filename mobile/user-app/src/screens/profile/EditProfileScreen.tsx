import React, { useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, FormField, FormProblem, PhotoPage, photos, PlainButton, PressScale } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';

export function EditProfileScreen() {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user, updateProfile } = useAuth();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatarUri, setAvatarUri] = useState<string | null>(user?.picture || null);
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ fullName?: string; phone?: string }>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(t('profile.photoPermissionTitle'), t('profile.photoPermissionMessage'));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
    const asset = result.canceled ? null : result.assets?.[0];
    if (asset?.base64) {
      setAvatarUri(asset.uri);
      setAvatarBase64(`data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`);
    }
  };

  const save = async () => {
    const digits = phone.replace(/\D/g, '');
    const wrong: typeof errors = {};
    if (!fullName.trim()) wrong.fullName = t('profile.errors.nameRequired');
    if (digits && digits.length !== 10) wrong.phone = t('profile.errors.phoneInvalid');
    setErrors(wrong);
    setProblem('');
    if (Object.keys(wrong).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({ fullName: fullName.trim(), phone: digits, profileImageBase64: avatarBase64 || undefined });
      Alert.alert(t('profile.updateSuccess'), '', [{ text: t('common.ok'), onPress: () => navigation.goBack() }]);
    } catch (error: any) {
      setProblem(error?.response?.data?.message || t('common.networkError'));
      page.current?.scrollToEnd({ animated: true });
    } finally {
      setSaving(false);
    }
  };

  const portrait = (
    <PressScale onPress={pickPhoto} accessibilityLabel={t('profile.changePhoto')} style={styles.spot}>
      <View style={styles.portrait}>
        {avatarUri
          ? <Image source={{ uri: avatarUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          : <AppText variant="display" color="#FFFFFF">{Array.from(fullName.trim())[0]?.toUpperCase() ?? 'ॐ'}</AppText>}
      </View>
      <View style={styles.camera}><Icon name="camera" size={18} color="#FFFFFF" /></View>
    </PressScale>
  );

  return (
    <PhotoPage title={t('profile.editProfile')} photo={photos.marigolds} tall={0.62} overPhoto={portrait} scrollRef={page}>
      <View style={styles.form}>
        <PlainButton label={t('profile.changePhoto')} icon="image-outline" onPress={pickPhoto} style={styles.change} />
        <FormField label={t('schedule.fullName')} value={fullName} onChangeText={(v) => { setFullName(v); setErrors((e) => ({ ...e, fullName: undefined })); }} error={errors.fullName} autoCapitalize="words" autoComplete="name" />
        <FormField label={t('schedule.phone')} value={phone} onChangeText={(v) => { setPhone(v.replace(/\D/g, '')); setErrors((e) => ({ ...e, phone: undefined })); }} error={errors.phone} keyboardType="phone-pad" maxLength={10} autoComplete="tel" />
        <FormField label={t('schedule.email')} value={user?.email || ''} editable={false} />
        <AppText variant="label" tone="muted" style={styles.locked}>{t('profile.emailLocked')}</AppText>
        {problem ? <FormProblem text={problem} /> : null}
        <ActionButton label={t('profile.saveChanges')} onPress={save} busy={saving} />
      </View>
    </PhotoPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    form: { paddingHorizontal: 20 },
    change: { marginTop: 18, alignSelf: 'flex-start' },
    locked: { marginTop: 8 },
    spot: { position: 'absolute', left: 20, bottom: 34 },
    portrait: {
      width: 108, height: 108, borderRadius: 54, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      borderWidth: 3, borderColor: colors.surface.page, backgroundColor: colors.primary.brand,
    },
    camera: {
      position: 'absolute', right: -2, bottom: 2, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
      backgroundColor: colors.primary.brand, borderWidth: 2, borderColor: colors.surface.page,
    },
  });
