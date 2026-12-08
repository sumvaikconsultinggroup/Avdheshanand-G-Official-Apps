'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { SectionHeading } from '../ui/SectionHeading';
import { Play, ArrowUpRight, Youtube } from 'lucide-react';
import api from '@/lib/api';

interface ShowcaseVideo {
  key: string;
  title: string;
  duration?: string;
  youtubeId?: string;
}

// Fallback list shown until the CMS responds (or if it has no videos yet)
const fallbackVideos: ShowcaseVideo[] = [
  { key: 'f1', title: 'The Nature of Consciousness', duration: '45 min' },
  { key: 'f2', title: 'Bhagavad Gita: Chapter 1', duration: '1:02 hr' },
  { key: 'f3', title: 'Meditation Techniques', duration: '35 min' },
  { key: 'f4', title: 'Understanding Karma', duration: '52 min' },
  { key: 'f5', title: 'Devi Bhagwat Recitation', duration: '48 min' },
  { key: 'f6', title: 'The Guru Principle', duration: '41 min' },
];

function extractYoutubeId(url?: string): string | undefined {
  if (!url) return undefined;
  const match =
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url);
  return match?.[1];
}

export function VideoShowcase() {
  const [videos, setVideos] = useState<ShowcaseVideo[]>(fallbackVideos);
  const [selectedVideo, setSelectedVideo] = useState(0);

  useEffect(() => {
    api
      .get('/videoseries')
      .then((response) => {
        const series = response.data?.data || response.data || [];
        if (!Array.isArray(series)) return;
        const flattened: ShowcaseVideo[] = [];
        for (const s of series) {
          for (const v of s.videos || []) {
            const youtubeId = extractYoutubeId(v.youtubeUrl);
            if (v.title) {
              flattened.push({
                key: `${s._id}-${v.videoId || flattened.length}`,
                title: v.title,
                duration: v.duration,
                youtubeId,
              });
            }
          }
        }
        if (flattened.length > 0) {
          // Playable videos first, cap at 6 for the home showcase
          flattened.sort((a, b) => Number(Boolean(b.youtubeId)) - Number(Boolean(a.youtubeId)));
          setVideos(flattened.slice(0, 6));
          setSelectedVideo(0);
        }
      })
      .catch(() => {
        // keep fallback
      });
  }, []);

  const current = videos[selectedVideo] || videos[0];
  const embedSrc = useMemo(
    () => (current?.youtubeId ? `https://www.youtube.com/embed/${current.youtubeId}?rel=0` : null),
    [current]
  );

  return (
    <section id="video-showcase" className="section-padding relative overflow-hidden bg-[var(--bg-raised)]">
      <div className="container-wide">
        <SectionHeading
          eyebrow="Satsang on screen"
          title="Video Discourses"
          subtitle="Watch transformative teachings from Swami Ji"
        />

        <div className="grid items-start gap-10 lg:grid-cols-[1.6fr,1fr] lg:gap-14">
          {/* Featured player */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="frame-editorial relative aspect-video bg-[var(--bg-night)]">
              {embedSrc ? (
                <iframe
                  key={embedSrc}
                  src={embedSrc}
                  title={current?.title || 'Swami Ji Discourse'}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <a
                  href="https://www.youtube.com/@avdheshanandg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#c99b3f]/50 text-[#ecd9ae] transition-transform duration-300 hover:scale-105">
                    <Play className="ml-1 h-6 w-6 fill-current" />
                  </span>
                  <span className="px-8 font-spiritual text-lg italic text-white/60">
                    Watch discourses on the official YouTube channel
                  </span>
                </a>
              )}
            </div>
            <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-[var(--line-soft)] pb-5">
              <h3 className="font-display text-xl text-[var(--text-strong)] md:text-2xl">
                {current?.title || 'Featured Discourse'}
              </h3>
              {current?.duration && (
                <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-soft)]">
                  {current.duration}
                </span>
              )}
            </div>
          </motion.div>

          {/* Playlist */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold)]">
              More discourses
            </p>

            <div className="mt-5 divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
              {videos.map((video, index) => {
                const isActive = selectedVideo === index;
                return (
                  <button
                    key={video.key}
                    onClick={() => setSelectedVideo(index)}
                    className="group flex w-full items-center gap-5 py-4 text-left transition-colors duration-300"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                        isActive
                          ? 'border-[var(--brand-maroon)] bg-[var(--brand-maroon)] text-[#f4ead8]'
                          : 'border-[var(--line-strong)] text-[var(--brand-maroon)] group-hover:border-[var(--brand-gold)]'
                      }`}
                    >
                      <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate font-display text-[15.5px] transition-colors duration-300 ${
                          isActive
                            ? 'text-[var(--brand-maroon)]'
                            : 'text-[var(--text-strong)] group-hover:text-[var(--brand-maroon)]'
                        }`}
                      >
                        {video.title}
                      </span>
                      {video.duration && (
                        <span className="mt-0.5 block text-xs text-[var(--text-soft)]">
                          {video.duration}
                        </span>
                      )}
                    </span>
                    <span className="font-display text-xs tracking-[0.2em] text-[var(--text-faint)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>

            <a
              href="https://www.youtube.com/@avdheshanandg"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary mt-7 w-full justify-center"
            >
              <Youtube className="h-4 w-4" />
              Visit YouTube Channel
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
