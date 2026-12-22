import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, Section } from '../../components/common';
import { localeFor, localized } from '../home/useHomeData';
import { ActionButton, DetailScreen, Hero, Passage, shareText, useOpenLink, useRecord } from './DetailScreen';
import { clock, LibraryRow, useTitle } from './LibraryCards';
import { Shelf } from './Shelf';
import type { LibraryItem } from './useLibrary';

type Podcast = LibraryItem & { videoUrl?: string; date?: string };

export function PodcastDetailScreen() {
  const { podcastId } = useRoute<any>().params as { podcastId: string };
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { data: podcast, status, retry } = useRecord<Podcast>(`/podcasts/${podcastId}`);
  const { data: all } = useRecord<Podcast[]>('/podcasts');
  const openLink = useOpenLink();
  const title = useTitle();

  const name = podcast ? title(podcast) : '';
  const about = localized(podcast?.descriptionTranslations, podcast?.description, lang);
  const meta = [
    podcast?.date && new Date(podcast.date).toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'long', year: 'numeric' }),
    podcast?.duration && clock(podcast.duration),
  ].filter(Boolean).join('  ·  ');
  const others = (all ?? []).filter((item) => item._id !== podcastId).slice(0, 5);
  const listen = podcast?.videoUrl ? () => openLink(podcast.videoUrl) : undefined;

  return (
    <DetailScreen
      status={status}
      onRetry={retry}
      missingText={t('details.podcast.notFound')}
      title={name}
      onShare={() => shareText(name, podcast?.videoUrl)}
      hero={<Hero uri={podcast?.coverImage} onPlay={listen} playLabel={t('details.podcast.listenNow')} />}
      footer={<>
        {others.length > 0 ? <Section title={t('details.podcast.moreEpisodes')}>
          {others.map((item, i) => (
            <LibraryRow key={item._id} kind="Podcasts" item={item} first={i === 0} onPress={() => navigation.push('PodcastDetail', { podcastId: item._id })} />
          ))}
        </Section> : null}
        <Shelf kind="Books" />
      </>}
    >
      <View style={styles.block}>
        {meta ? <AppText tone="muted">{meta}</AppText> : null}
        {listen ? <ActionButton icon="play" label={t('details.podcast.listenNow')} onPress={listen} /> : null}
      </View>
      {about ? <Passage text={about} /> : null}
    </DetailScreen>
  );
}

const styles = StyleSheet.create({ block: { paddingHorizontal: 20, marginTop: 4 } });
