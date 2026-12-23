import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CollectionScreen, Group, ImageField, openLink, photoPart, Row, TextField } from '../../components/ui';
import { colors, spacing, typography } from '../../theme';
import { VideoSeries } from '../../types';
import { formatDate, formatNumber, plural } from '../../utils/format';

interface SeriesForm {
  title: string;
  description: string;
  category: string;
  photo: string | null;
}

const countOf = (series: VideoSeries) => series.videoCount || series.videos?.length || 0;

export function VideosScreen() {
  return (
    <CollectionScreen<VideoSeries, SeriesForm>
      module="videos"
      endpoint="/videoseries"
      one="series"
      many="video series"
      icon="movie-open-outline"
      nameOf={(series) => series.title}
      searchOf={(series) => `${series.title} ${series.category || ''} ${(series.videos || []).map((v) => v.title).join(' ')}`}
      searchHint="Search series and videos"
      rowOf={(series) => ({
        title: series.title,
        image: series.coverImage || series.thumbnail,
        lines: [plural(countOf(series), 'video'), series.category],
      })}
      blank={() => ({ title: '', description: '', category: '', photo: null })}
      toForm={(series) => ({ title: series.title || '', description: series.description || '', category: series.category || '', photo: null })}
      rules={(form) => ({ title: !form.title.trim() && 'Give the series a title.' })}
      toBody={(form) => {
        const body = new FormData();
        body.append('title', form.title);
        body.append('description', form.description);
        if (form.category) body.append('category', form.category);
        if (form.photo) body.append('coverImage', photoPart(form.photo));
        return body;
      }}
      note="Appears in the app and on the website as soon as you save."
      createdText="Series published"
      deleteText="The series and its video list will disappear from the app and website straight away."
      fields={(form, series, locked) => (
        <>
          <Group>
            <TextField label="Title" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} locked={locked} />
            <TextField label="Description" multiline value={form.values.description} onChange={(v) => form.set('description', v)} locked={locked} />
            <TextField label="Category" value={form.values.category} onChange={(v) => form.set('category', v)} locked={locked} />
            <ImageField label="Cover photo" picked={form.values.photo} current={series?.coverImage} onPick={(v) => form.set('photo', v)} locked={locked} />
          </Group>
          {series ? (
            <Group title={countOf(series) ? `Videos in this series (${countOf(series)})` : 'Videos in this series'}>
              {series.videos?.length ? (
                <View style={styles.videos}>
                  {series.videos.map((video) => (
                    <Row
                      key={video.videoId}
                      title={video.title}
                      image={video.coverImage || video.thumbnail}
                      icon="play-circle-outline"
                      lines={[
                        [video.duration, video.views === undefined ? '' : `${formatNumber(video.views)} views`].filter(Boolean).join(' · '),
                        formatDate(video.publishedAt),
                      ]}
                      hint="Opens on YouTube"
                      onPress={video.youtubeUrl ? () => openLink(video.youtubeUrl) : undefined}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.none}>No videos have been added to this series yet.</Text>
              )}
            </Group>
          ) : null}
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  videos: { gap: spacing.smd },
  none: { ...typography.body, color: colors.text.secondary },
});
