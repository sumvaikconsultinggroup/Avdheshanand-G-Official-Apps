import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../components/common';
import type { Video } from '../../types';
import { ActionButton, DetailScreen, Hero, Passage, shareText, useOpenLink, useRecord } from './DetailScreen';
import { LibraryRow, useTitle } from './LibraryCards';
import { Shelf } from './Shelf';
import { localized } from '../home/useHomeData';
import type { LibraryItem } from './useLibrary';

type Series = LibraryItem & { videos?: Video[] };

/** Some episodes carry their picture in `thumbnail`; in others that field is a caption. */
function episodeCover({ coverImage, thumbnail, videoId }: Video) {
  if (coverImage) return coverImage;
  if (videoId) return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
  return thumbnail?.startsWith('http') ? thumbnail : undefined;
}

export function VideoSeriesScreen() {
  const { seriesId } = useRoute<any>().params as { seriesId: string };
  const { t, i18n } = useTranslation();
  const { data: series, status, retry } = useRecord<Series>(`/videoseries/${seriesId}`);
  const openLink = useOpenLink();
  const title = useTitle();

  const name = series ? title(series) : '';
  const videos = series?.videos ?? [];
  const about = localized(series?.descriptionTranslations, series?.description, i18n.language || 'en');
  const first = videos[0]?.youtubeUrl;

  return (
    <DetailScreen
      status={status}
      onRetry={retry}
      missingText={t('details.video.notFound')}
      title={name}
      onShare={() => shareText(name, first)}
      hero={<Hero uri={series?.coverImage} onPlay={first ? () => openLink(first) : undefined} playLabel={t('details.video.watch')} />}
      footer={<Shelf kind="Books" />}
      items={videos}
      itemKey={(video, index) => video.videoId ?? video._id ?? String(index)}
      renderItem={(video, index) => (
        <LibraryRow
          kind="Videos"
          item={{ ...video, _id: video.videoId ?? String(index), coverImage: episodeCover(video) }}
          first={index === 0}
          fullTitle
          onPress={() => openLink(video.youtubeUrl)}
        />
      )}
    >
      <View style={styles.block}>
        <AppText tone="muted">{t('details.video.count', { count: videos.length })}</AppText>
        {first ? <ActionButton icon="youtube" label={t('details.video.watch')} onPress={() => openLink(first)} /> : null}
      </View>
      {about ? <Passage text={about} collapsed /> : null}
      {videos.length > 0 ? (
        <AppText variant="heading" accessibilityRole="header" style={styles.listTitle}>{t('details.video.episodes')}</AppText>
      ) : null}
    </DetailScreen>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: 20, marginTop: 4 },
  listTitle: { marginHorizontal: 20, marginTop: 28, marginBottom: 12 },
});
