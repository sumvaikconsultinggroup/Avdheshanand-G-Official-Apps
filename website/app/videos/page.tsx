'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight, Eye, Loader2, Play, Video } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';

const fallbackVideos = [
  {
    title: 'Devi Bhagwat Katha — Part 1',
    description: 'Sacred discourse on the divine Devi Bhagwat scripture.',
    thumbnail: '/assets/videoseries/hqdefault.jpg',
    duration: '1:15:00',
    views: '234K',
    category: 'Scripture',
  },
  {
    title: 'The Nature of Consciousness',
    description: 'Understanding the essence of awareness through Vedantic wisdom.',
    thumbnail: '/assets/videoseries/hqdefault1.jpg',
    duration: '45:30',
    views: '189K',
    category: 'Vedanta',
  },
  {
    title: 'Bhagavad Gita: The Song of the Divine',
    description: 'Illuminating discourse on the timeless wisdom of the Gita.',
    thumbnail: '/assets/videoseries/hqdefault2.jpg',
    duration: '1:02:15',
    views: '312K',
    category: 'Scripture',
  },
  {
    title: 'Meditation and the Mind',
    description: 'Practical guidance on mastering the mind through meditation.',
    thumbnail: '/assets/videoseries/hqdefault3.jpg',
    duration: '38:20',
    views: '156K',
    category: 'Practice',
  },
  {
    title: 'International Yoga Day — Times Square',
    description: 'Historic address at Times Square, New York for International Yoga Day.',
    thumbnail: '/assets/videoseries/hqdefault4.jpg',
    duration: '52:10',
    views: '98K',
    category: 'Events',
  },
  {
    title: 'Maha Kumbh Discourse 2025',
    description: 'Divine satsang delivered at the sacred Maha Kumbh gathering.',
    thumbnail: '/assets/videoseries/hqdefault5.jpg',
    duration: '48:45',
    views: '275K',
    category: 'Satsang',
  },
];

interface VideoItem {
  _id?: string;
  title: string;
  description?: string;
  thumbnail?: string;
  image?: string;
  duration?: string;
  views?: string;
  viewCount?: number;
  category?: string;
  videoUrl?: string;
}

// Backend /videoseries returns series with nested videos[] — flatten into playable cards
interface SeriesVideo {
  videoId?: string;
  title?: string;
  thumbnail?: string;
  coverImage?: string;
  youtubeUrl?: string;
  description?: string;
  duration?: string;
  publishedAt?: string;
  views?: number;
}

interface VideoSeries {
  _id?: string;
  title?: string;
  description?: string;
  thumbnail?: string;
  coverImage?: string;
  category?: string;
  videos?: SeriesVideo[];
}

const isUrl = (value?: string) => Boolean(value && /^https?:\/\//.test(value));

function extractYoutubeId(url?: string): string | undefined {
  if (!url) return undefined;
  const match =
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url);
  return match?.[1];
}

// The CMS sometimes stores titles in the thumbnail field — fall back to the
// YouTube thumbnail derived from the video URL.
function resolveThumbnail(video: SeriesVideo, series: VideoSeries): string | undefined {
  if (isUrl(video.thumbnail)) return video.thumbnail;
  if (isUrl(video.coverImage)) return video.coverImage;
  const youtubeId = extractYoutubeId(video.youtubeUrl);
  if (youtubeId) return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
  if (isUrl(series.thumbnail)) return series.thumbnail;
  if (isUrl(series.coverImage)) return series.coverImage;
  return undefined;
}

function flattenSeries(seriesList: VideoSeries[]): VideoItem[] {
  const items: VideoItem[] = [];
  for (const series of seriesList) {
    const seriesCategory = series.category || series.title || 'Series';
    if (Array.isArray(series.videos) && series.videos.length > 0) {
      for (const video of series.videos) {
        items.push({
          _id: `${series._id}-${video.videoId}`,
          title: video.title || series.title || 'Discourse',
          description: video.description || series.description,
          thumbnail: resolveThumbnail(video, series),
          duration: video.duration,
          viewCount: video.views,
          category: seriesCategory,
          videoUrl: video.youtubeUrl,
        });
      }
    } else if (series.title) {
      // Series without nested videos — show the series itself
      items.push({
        _id: series._id,
        title: series.title,
        description: series.description,
        thumbnail: isUrl(series.thumbnail)
          ? series.thumbnail
          : isUrl(series.coverImage)
            ? series.coverImage
            : undefined,
        category: seriesCategory,
      });
    }
  }
  return items;
}

export default function VideosPage() {
  const { t } = useTranslation('videos');
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    api
      .get('/videoseries')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        const flattened = Array.isArray(data) ? flattenSeries(data) : [];
        setVideos(flattened.length > 0 ? flattened : fallbackVideos);
      })
      .catch(() => {
        setVideos(fallbackVideos);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const dynamicCategories = Array.from(
      new Set(
        videos
          .map((video) => video.category)
          .filter((value): value is string => Boolean(value))
      )
    );
    return ['All', ...dynamicCategories];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'All') return videos;
    return videos.filter((video) => video.category === selectedCategory);
  }, [videos, selectedCategory]);

  const visibleVideos = filteredVideos.slice(0, visibleCount);
  const canLoadMore = visibleCount < filteredVideos.length;

  const formatViews = (views?: string | number) => {
    if (!views) return '0';
    if (typeof views === 'string') return views;
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views.toString();
  };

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
        <div className="container-wide">
          {/* Category filter */}
          <div className="mb-14 flex flex-wrap items-baseline justify-center gap-x-8 gap-y-3 border-b border-[var(--line-soft)] pb-5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setVisibleCount(6);
                }}
                data-active={selectedCategory === category}
                className={`link-underline pb-1 text-[13px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 ${
                  selectedCategory === category
                    ? 'text-[var(--brand-maroon)]'
                    : 'text-[var(--text-soft)] hover:text-[var(--text-strong)]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
              <p className="text-sm text-[var(--text-soft)]">Loading videos...</p>
            </div>
          )}

          {!loading && filteredVideos.length === 0 && (
            <div className="py-24 text-center">
              <Video className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
              <h3 className="font-display text-2xl text-[var(--text-strong)]">{t('noVideos')}</h3>
            </div>
          )}

          {!loading && filteredVideos.length > 0 && (
            <div className="grid gap-x-7 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
              {visibleVideos.map((video, index) => (
                <motion.article
                  key={video._id || video.title}
                  initial={{ opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ delay: (index % 3) * 0.08, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className={`group ${video.videoUrl ? 'cursor-pointer' : ''}`}
                  onClick={() => {
                    if (video.videoUrl) {
                      window.open(video.videoUrl, '_blank', 'noopener,noreferrer');
                    }
                  }}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--bg-sunken)]">
                    <Image
                      src={video.thumbnail || video.image || '/assets/videoseries/hqdefault.jpg'}
                      alt={video.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1d0e11]/60 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-90" />
                    <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />

                    {video.duration && (
                      <span className="absolute bottom-3.5 right-3.5 rounded-full bg-[#160a0c]/70 px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-white/90 backdrop-blur-sm">
                        {video.duration}
                      </span>
                    )}

                    {/* Play affordance */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-14 w-14 scale-90 items-center justify-center rounded-full border border-white/50 bg-white/10 text-white opacity-0 backdrop-blur-sm transition-all duration-400 group-hover:scale-100 group-hover:opacity-100">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </div>
                  </div>

                  {/* Meta */}
                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-gold)]">
                        {video.category || 'Video'}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-soft)]">
                        <Eye className="h-3.5 w-3.5" />
                        {formatViews(video.views || video.viewCount)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-xl leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)]">
                      {video.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--text-body)]">
                      {video.description || ''}
                    </p>
                  </div>
                </motion.article>
              ))}
            </div>
          )}

          {!loading && filteredVideos.length > 0 && canLoadMore && (
            <div className="mt-16 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((current) => current + 6)}
                className="btn-secondary"
              >
                Load more videos
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
