'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Clock, Headphones, Loader2, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';

const fallbackPodcasts = [
  {
    title: 'Understanding Advaita Vedanta',
    description: 'A profound exploration of non-duality and the nature of ultimate reality.',
    duration: '45 min',
    episode: 'Episode 1',
    listens: '15.2K',
  },
  {
    title: 'The Art of Dhyana Meditation',
    description: 'Practical guidance on the ancient practice of deep meditation.',
    duration: '38 min',
    episode: 'Episode 2',
    listens: '12.5K',
  },
  {
    title: 'Karma: The Universal Law',
    description: 'Understanding how our actions shape our destiny and spiritual evolution.',
    duration: '42 min',
    episode: 'Episode 3',
    listens: '9.8K',
  },
  {
    title: 'The Guru-Disciple Tradition',
    description: 'The sacred bond between teacher and student in the spiritual journey.',
    duration: '52 min',
    episode: 'Episode 4',
    listens: '11.3K',
  },
  {
    title: 'Living Dharma in Modern Times',
    description: 'How to integrate timeless spiritual principles in contemporary life.',
    duration: '35 min',
    episode: 'Episode 5',
    listens: '10.1K',
  },
  {
    title: 'Questions from Seekers',
    description: 'Swami Ji answers heartfelt spiritual queries from devotees worldwide.',
    duration: '48 min',
    episode: 'Episode 6',
    listens: '8.7K',
  },
];

interface Podcast {
  _id?: string;
  title: string;
  description?: string;
  duration?: string;
  episode?: string;
  episodeNumber?: number;
  listens?: string;
  listenCount?: number;
  videoUrl?: string;
  audioUrl?: string;
  link?: string;
  thumbnail?: string;
  coverImage?: string;
  category?: string;
  date?: string;
  featured?: boolean;
  videoId?: string;
}

const isUrl = (value?: string) => Boolean(value && /^https?:\/\//.test(value));

// The CMS sometimes stores titles in the thumbnail field — fall back to the
// YouTube thumbnail derived from videoId.
function podcastThumb(podcast: Podcast): string | undefined {
  if (isUrl(podcast.thumbnail)) return podcast.thumbnail;
  if (isUrl(podcast.coverImage)) return podcast.coverImage;
  if (podcast.videoId) return `https://i.ytimg.com/vi/${podcast.videoId}/hqdefault.jpg`;
  return undefined;
}

export default function PodcastsPage() {
  const { t } = useTranslation('podcasts');
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(8);

  useEffect(() => {
    api
      .get('/podcasts')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        setPodcasts(data.length > 0 ? data : fallbackPodcasts);
      })
      .catch(() => {
        setPodcasts(fallbackPodcasts);
      })
      .finally(() => setLoading(false));
  }, []);

  const formatListens = (listens?: string | number) => {
    if (!listens) return '0';
    if (typeof listens === 'string') return listens;
    if (listens >= 1000000) return `${(listens / 1000000).toFixed(1)}M`;
    if (listens >= 1000) return `${(listens / 1000).toFixed(1)}K`;
    return listens.toString();
  };

  const getEpisode = (podcast: Podcast, index: number) => {
    if (podcast.episode) return podcast.episode;
    if (podcast.episodeNumber) return `Episode ${podcast.episodeNumber}`;
    return `Episode ${index + 1}`;
  };

  const getPodcastLink = (podcast: Podcast) => podcast.audioUrl || podcast.videoUrl || podcast.link || '';

  const featuredPodcast = podcasts.find((p) => p.featured) || podcasts[0];
  const archive = podcasts.filter((p) => p !== featuredPodcast);
  const visibleArchive = archive.slice(0, visibleCount - 1);
  const canLoadMore = visibleCount < podcasts.length;

  return (
    <div>
      <PageHero
        tone="dark"
        eyebrow={t('hero.sanskritTitle')}
        title={t('hero.title')}
        highlight={t('hero.titleHighlight')}
        subtitle={t('hero.subtitle')}
      />

      <section className="section-padding grain relative">
        <div className="container-custom">
          {loading && (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
              <p className="text-sm text-[var(--text-soft)]">Loading podcasts...</p>
            </div>
          )}

          {!loading && podcasts.length === 0 && (
            <div className="py-24 text-center">
              <Headphones className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
              <h3 className="font-display text-2xl text-[var(--text-strong)]">{t('noPodcasts')}</h3>
            </div>
          )}

          {/* Featured episode */}
          {!loading && featuredPodcast && (
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="card-night grain mx-auto max-w-4xl p-9 md:p-14"
            >
              <div className="grid gap-9 md:grid-cols-[auto,1fr] md:items-center">
                <button
                  type="button"
                  onClick={() => {
                    const podcastLink = getPodcastLink(featuredPodcast);
                    if (podcastLink) {
                      window.open(podcastLink, '_blank', 'noopener,noreferrer');
                    }
                  }}
                  className="group relative mx-auto block disabled:cursor-not-allowed disabled:opacity-50 md:mx-0"
                  disabled={!getPodcastLink(featuredPodcast)}
                  aria-label="Play latest episode"
                >
                  {podcastThumb(featuredPodcast) ? (
                    <span className="relative block h-40 w-40 overflow-hidden rounded-2xl ring-1 ring-[#c99b3f]/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={podcastThumb(featuredPodcast)}
                        alt={featuredPodcast.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-[#160a0c]/30 transition-colors duration-300 group-hover:bg-[#160a0c]/15">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/60 bg-white/10 text-white backdrop-blur-sm">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </span>
                    </span>
                  ) : (
                    <span className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#c99b3f]/50 text-[#ecd9ae] transition-all duration-400 group-hover:border-[#c99b3f]">
                      <Play className="ml-1 h-8 w-8 fill-current" />
                      <span className="absolute inset-0 rounded-full border border-[#c99b3f]/25 transition-transform duration-700 group-hover:scale-125 group-hover:opacity-0" />
                    </span>
                  )}
                </button>

                <div className="text-center md:text-left">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--brand-gold-bright)]">
                    Latest episode
                  </p>
                  <h2 className="mt-4 font-display text-2xl leading-snug text-[var(--text-inverse)] md:text-4xl">
                    {featuredPodcast.title}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-white/55 md:text-[15px]">
                    {featuredPodcast.description}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-white/45 md:justify-start">
                    <span className="inline-flex items-center gap-2 uppercase tracking-[0.18em]">
                      <Clock className="h-3.5 w-3.5 text-[var(--brand-gold-bright)]" />
                      {featuredPodcast.duration || '45 min'}
                    </span>
                    <span className="inline-flex items-center gap-2 uppercase tracking-[0.18em]">
                      <Headphones className="h-3.5 w-3.5 text-[var(--brand-gold-bright)]" />
                      {formatListens(featuredPodcast.listens || featuredPodcast.listenCount)} listens
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Archive */}
          {!loading && archive.length > 0 && (
            <div className="mx-auto mt-20 max-w-4xl">
              <p className="eyebrow mb-8">The archive</p>
              <div className="divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
                {visibleArchive.map((podcast, index) => {
                  const link = getPodcastLink(podcast);
                  return (
                    <motion.article
                      key={podcast._id || podcast.title}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-30px' }}
                      transition={{ delay: (index % 8) * 0.04, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                      className="group flex items-center gap-6 py-6"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (link) window.open(link, '_blank', 'noopener,noreferrer');
                        }}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--brand-maroon)] transition-all duration-300 hover:border-[var(--brand-gold)] hover:bg-[var(--brand-maroon)] hover:text-[#f4ead8] disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={!link}
                        aria-label={`Play ${podcast.title}`}
                      >
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-gold)]">
                          {getEpisode(podcast, index + 1)}
                          {podcast.duration && (
                            <span className="ml-3 normal-case tracking-normal text-[var(--text-soft)]">
                              · {podcast.duration}
                            </span>
                          )}
                        </p>
                        <h3 className="mt-1.5 truncate font-display text-lg leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)] md:text-xl">
                          {podcast.title}
                        </h3>
                        <p className="mt-1 line-clamp-1 text-sm leading-relaxed text-[var(--text-body)]">
                          {podcast.description}
                        </p>
                      </div>

                      <span className="hidden shrink-0 items-center gap-1.5 text-xs text-[var(--text-soft)] sm:inline-flex">
                        <Headphones className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                        {formatListens(podcast.listens || podcast.listenCount)}
                      </span>
                    </motion.article>
                  );
                })}
              </div>

              {canLoadMore && (
                <div className="mt-12 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((current) => current + 8)}
                    className="btn-secondary"
                  >
                    Load more episodes
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Platforms */}
      <section className="border-t border-[var(--line-soft)] bg-[var(--bg-raised)] py-20">
        <div className="container-custom max-w-3xl text-center">
          <p className="eyebrow eyebrow-center">Listen anywhere</p>
          <h3 className="heading-display mt-5 text-3xl">On your preferred platform</h3>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-soft)]">
            Follow updates across Spotify, Apple Podcasts, YouTube Music, and the official YouTube channel.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {[
              { label: 'Spotify', href: 'https://open.spotify.com/search/avdheshanandg' },
              { label: 'Apple Podcasts', href: 'https://podcasts.apple.com/us/search?term=avdheshanandg' },
              { label: 'YouTube Music', href: 'https://music.youtube.com/search?q=avdheshanandg' },
              { label: 'YouTube', href: 'https://www.youtube.com/@avdheshanandg' },
            ].map((platform) => (
              <a
                key={platform.label}
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] px-6 py-3 text-sm font-medium text-[var(--text-strong)] transition-colors duration-300 hover:border-[var(--brand-gold)] hover:text-[var(--brand-maroon)]"
              >
                {platform.label}
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--brand-gold)] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
