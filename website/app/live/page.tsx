'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, Loader2, PlayCircle } from 'lucide-react';
import api from '@/lib/api';
import { PageHero } from '@/components/ui/PageHero';

interface Stream {
  _id: string;
  title: string;
  description?: string;
  youtubeVideoId: string;
  streamType: string;
  scheduledStart: string;
  isLive: boolean;
}

export default function LivePage() {
  const [activeStream, setActiveStream] = useState<Stream | null>(null);
  const [upcomingStreams, setUpcomingStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStreams = async () => {
      try {
        const res = await api.get('/livestream/active');
        const payload = (res.data as any)?.data || res.data || {};
        setActiveStream(payload.active || null);
        setUpcomingStreams(Array.isArray(payload.upcoming) ? payload.upcoming : []);
      } catch {
        setActiveStream(null);
        setUpcomingStreams([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStreams();
  }, []);

  return (
    <main className="min-h-screen">
      <PageHero
        tone="dark"
        eyebrow="Live darshan"
        title="Watch spiritual"
        highlight="broadcasts"
        subtitle="Join live satsang, discourse, and special events, or review the next scheduled stream."
      />

      <section className="section-padding grain relative">
        <div className="container-wide">
          {loading && (
            <div className="flex min-h-[320px] flex-col items-center justify-center">
              <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
              <p className="text-sm text-[var(--text-soft)]">Loading stream information...</p>
            </div>
          )}

          {!loading && (
            <div className="grid gap-14 lg:grid-cols-[1.6fr,0.9fr] lg:gap-16">
              {/* Player */}
              <motion.div
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeStream ? (
                  <>
                    <div className="mb-6 flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-2 rounded-full border border-red-300/50 bg-red-50 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-red-700">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-600" />
                        </span>
                        Live now
                      </span>
                      <h1 className="font-display text-2xl text-[var(--text-strong)] md:text-3xl">
                        {activeStream.title}
                      </h1>
                    </div>
                    <div className="frame-editorial aspect-video bg-[var(--bg-night)]">
                      <iframe
                        src={`https://www.youtube.com/embed/${activeStream.youtubeVideoId}?autoplay=1&rel=0`}
                        title={activeStream.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                    {activeStream.description && (
                      <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-[var(--text-body)]">
                        {activeStream.description}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--line-strong)] text-center">
                    <PlayCircle className="h-12 w-12 text-[var(--brand-gold)]/70" strokeWidth={1.25} />
                    <h2 className="mt-6 font-display text-2xl text-[var(--text-strong)] md:text-3xl">
                      No live stream right now
                    </h2>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-soft)]">
                      The next satsang or discourse will appear here automatically once it is scheduled.
                    </p>
                  </div>
                )}
              </motion.div>

              {/* Upcoming */}
              <motion.aside
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="eyebrow">Upcoming</p>
                <h2 className="heading-display mt-4 text-2xl md:text-3xl">
                  Next scheduled streams
                </h2>

                <div className="mt-8 divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
                  {upcomingStreams.length > 0 ? (
                    upcomingStreams.map((stream) => (
                      <div key={stream._id} className="group py-6">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-gold)]">
                          {stream.streamType}
                        </p>
                        <h3 className="mt-2 font-display text-lg leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)] md:text-xl">
                          {stream.title}
                        </h3>
                        <p className="mt-2.5 flex items-center gap-2 text-xs text-[var(--text-soft)]">
                          <CalendarDays className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                          {new Date(stream.scheduledStart).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-sm leading-relaxed text-[var(--text-soft)]">
                      No upcoming streams have been published yet.
                    </div>
                  )}
                </div>
              </motion.aside>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
