import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, BlankRows, LinkRow, PhotoPage, photos, PhotoStory, PhotoTile, Section, Steps } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { rupees } from '../donate/causes';
import { ASHRAM, openAddress } from '../explore/ashram';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { sized } from '../home/useHomeData';

interface Room {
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
}

export function RoomsScreen() {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { data, status, refresh, refreshing } = useRecord<Room[]>('/roombooking', { keep: false });
  const rooms = (Array.isArray(data) ? data : []).filter((room) => room.isDeleted !== true);

  const ask = (room?: Room) => navigation.navigate('ContactForm', {
    prefillSubject: room?.name ? `Ashram stay: ${room.name}` : 'Ashram stay',
    titleOverride: t('rooms.askTitle'),
    introTextOverride: t('rooms.askText'),
  });

  return (
    <PhotoPage title={t('appDrawer.items.ashramStay')} lead={t('rooms.lead')} photo={photos.valley} tall={0.96} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.pad}>
        <ActionButton label={t('rooms.askTitle')} icon="email-outline" onPress={() => ask()} />
      </View>

      <Section title={t('rooms.listTitle')}>
        {status === 'loading' ? <BlankRows count={3} /> : null}
        <View style={styles.pad}>
          {status !== 'loading' && rooms.length === 0 ? (
            <AppText variant="reading" tone="muted">{t(status === 'failed' ? 'rooms.unavailable' : 'rooms.empty')}</AppText>
          ) : null}
          {rooms.map((room) => {
            const image = room.images?.find((src) => typeof src === 'string' && src.startsWith('http'));
            const free = room.available !== false && room.isBooked !== true;
            return (
              <View key={room._id || room.name} style={styles.room}>
                {image ? <Image source={{ uri: sized(image, 1000) }} style={[styles.picture, { backgroundColor: colors.surface.sunken }]} contentFit="cover" transition={200} accessible={false} /> : null}
                <View style={styles.head}>
                  <AppText variant="heading" style={styles.flex}>{room.name || t('rooms.room')}</AppText>
                  {room.price ? <AppText variant="heading" tone="accent">{rupees(room.price)}</AppText> : null}
                </View>
                <AppText tone="muted">{[room.place, t('rooms.sleeps', { number: room.occupancy || 1 })].filter(Boolean).join('  ·  ')}</AppText>
                {room.description ? <AppText variant="reading">{room.description}</AppText> : null}
                <LinkRow icon={free ? 'check-circle' : 'minus-circle-outline'} title={t(free ? 'rooms.free' : 'rooms.taken')} detail={free ? t('rooms.askTitle') : undefined} onPress={free ? () => ask(room) : undefined} />
              </View>
            );
          })}
        </View>
      </Section>

      <PhotoStory photo={photos.haridwarView} ratio={1.5} title={t('more.stay.title')} style={styles.plan} />
      <Steps
        items={[
          { icon: 'calendar-range', title: t('rooms.askTitle'), text: t('rooms.askText') },
          { icon: 'email-check-outline', title: t('more.stay.replyTitle'), text: t('more.stay.replyText') },
        ]}
      />

      <Section title={t('schedule.ashram')}>
        <View style={styles.pad}>
          <PhotoTile ratio={1.5} photo={photos.haridwar} title={ASHRAM.address} detail={t('schedule.directions')} icon="arrow-right" onPress={openAddress} />
          <LinkRow icon="phone-outline" title={ASHRAM.phone} detail={t('contact.phone')} onPress={() => ASHRAM.open(`tel:${ASHRAM.phone.replace(/\s/g, '')}`)} />
          <LinkRow photo={photos.satsang} title={t('home.quickLinksItems.schedule')} detail={t('onboarding.slides.scheduleTitle')} onPress={() => navigation.navigate('Main', { screen: 'Schedule' })} last />
        </View>
      </Section>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  plan: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  room: { gap: 6, marginBottom: 26 },
  picture: { width: '100%', aspectRatio: 1.6, borderRadius: 20, marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
});
