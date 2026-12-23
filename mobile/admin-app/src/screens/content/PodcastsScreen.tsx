import React from 'react';
import { Button, CollectionScreen, DateField, Group, ImageField, openLink, photoPart, Status, SwitchField, TextField } from '../../components/ui';
import { Podcast } from '../../types';
import { formatDate, isUrl, isYouTubeVideo, parseDate, toYmd } from '../../utils/format';

interface PodcastForm {
  title: string;
  description: string;
  videoUrl: string;
  category: string;
  date: string;
  duration: string;
  featured: boolean;
  photo: string | null;
}

export function PodcastsScreen() {
  return (
    <CollectionScreen<Podcast, PodcastForm>
      module="podcasts"
      endpoint="/podcasts"
      one="podcast"
      many="podcasts"
      icon="microphone-outline"
      nameOf={(podcast) => podcast.title}
      searchOf={(podcast) => `${podcast.title} ${podcast.category || ''} ${podcast.description || ''}`}
      searchHint="Search by title or category"
      sort={(a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)}
      rowOf={(podcast) => ({
        title: podcast.title,
        image: podcast.coverImage || podcast.thumbnail,
        lines: [[podcast.category, podcast.duration].filter(Boolean).join(' · '), formatDate(podcast.date)],
        status: podcast.featured ? <Status label="Featured" tone="warning" icon="star" /> : undefined,
      })}
      blank={() => ({ title: '', description: '', videoUrl: '', category: '', date: toYmd(new Date()), duration: '', featured: false, photo: null })}
      toForm={(podcast) => ({
        title: podcast.title || '',
        description: podcast.description || '',
        videoUrl: podcast.videoUrl || '',
        category: podcast.category || '',
        date: podcast.date || '',
        duration: podcast.duration || '',
        featured: podcast.featured || false,
        photo: null,
      })}
      rules={(form) => ({
        title: !form.title.trim() && 'Give the podcast a title.',
        videoUrl: !form.videoUrl.trim() ? 'Paste the YouTube link.' : !isUrl(form.videoUrl) ? 'Links start with https://' : !isYouTubeVideo(form.videoUrl) && 'This is not a link to a YouTube video.',
      })}
      toBody={(form, podcast) => {
        const body = new FormData();
        body.append('title', form.title);
        body.append('description', form.description);
        body.append('videoUrl', form.videoUrl.trim());
        if (form.category || podcast) body.append('category', form.category);
        if (form.date) body.append('date', form.date);
        if (form.duration || podcast) body.append('duration', form.duration);
        body.append('featured', String(form.featured));
        if (form.photo) body.append('coverImage', photoPart(form.photo));
        return body;
      }}
      note="Appears in the app and on the website as soon as you save."
      createdText="Podcast published"
      fields={(form, podcast, locked) => (
        <Group>
          <TextField label="Title" required value={form.values.title} onChange={(v) => form.set('title', v)} error={form.errors.title} locked={locked} />
          <TextField label="YouTube link" required value={form.values.videoUrl} onChange={(v) => form.set('videoUrl', v)} error={form.errors.videoUrl} placeholder="https://" keyboardType="url" autoCapitalize="none" autoCorrect={false} locked={locked} />
          {podcast?.videoUrl ? <Button title="Watch on YouTube" icon="play-circle-outline" variant="secondary" onPress={() => openLink(podcast.videoUrl)} /> : null}
          <TextField label="Description" multiline value={form.values.description} onChange={(v) => form.set('description', v)} locked={locked} />
          <TextField label="Category" value={form.values.category} onChange={(v) => form.set('category', v)} locked={locked} />
          <TextField label="Length" value={form.values.duration} onChange={(v) => form.set('duration', v)} placeholder="45:30" locked={locked} />
          <DateField label="Date" value={form.values.date} onChange={(v) => form.set('date', v)} locked={locked} />
          <SwitchField label="Feature this podcast" text="Shows it ahead of the others." value={form.values.featured} onChange={(v) => form.set('featured', v)} locked={locked} />
          <ImageField label="Cover photo" picked={form.values.photo} current={podcast?.coverImage} onPick={(v) => form.set('photo', v)} hint="Without one, the YouTube picture is used." locked={locked} />
        </Group>
      )}
    />
  );
}
