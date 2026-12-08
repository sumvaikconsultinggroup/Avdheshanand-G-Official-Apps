'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Loader2, Newspaper, Presentation } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';

interface PrintMediaItem {
  _id: string;
  title: string;
  image?: string;
  link?: string;
  description?: string;
  createdAt?: string;
}

interface TalkItem {
  _id: string;
  institution: string;
  image?: string;
  date?: string;
}

export default function MediaPage() {
  const [printMedia, setPrintMedia] = useState<PrintMediaItem[]>([]);
  const [talks, setTalks] = useState<TalkItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([api.get('/printmedia'), api.get('/talks')])
      .then(([printRes, talksRes]) => {
        if (printRes.status === 'fulfilled') {
          const data = printRes.value.data?.data || printRes.value.data || [];
          if (Array.isArray(data)) setPrintMedia(data);
        }
        if (talksRes.status === 'fulfilled') {
          const data = talksRes.value.data?.data || talksRes.value.data || [];
          if (Array.isArray(data)) setTalks(data);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) return dateStr;
    return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  return (
    <div>
      <PageHero
        eyebrow="In the world"
        title="Press &"
        highlight="Talks"
        subtitle="Newspaper coverage, institutional addresses, and public engagements of Swami Ji across India and abroad."
      />

      {loading && (
        <div className="flex flex-col items-center justify-center py-28">
          <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
          <p className="text-sm text-[var(--text-soft)]">Loading media coverage...</p>
        </div>
      )}

      {/* ------------------------------------------------ Print media */}
      {!loading && (
        <section className="section-padding grain relative">
          <div className="container-wide">
            <SectionHeading
              eyebrow="Print media"
              title="In the Newspapers"
              subtitle="Coverage of Swami Ji’s message and mission in the national press"
            />

            {printMedia.length === 0 ? (
              <div className="py-16 text-center">
                <Newspaper className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
                <p className="text-sm text-[var(--text-soft)]">
                  No press coverage has been published yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
                {printMedia.map((item, index) => {
                  const CardBody = (
                    <>
                      {item.image && (
                        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[var(--bg-sunken)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                          <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />
                        </div>
                      )}
                      <div className="mt-5">
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-gold)]">
                            Press
                          </p>
                          {item.link && (
                            <ArrowUpRight className="h-4 w-4 text-[var(--brand-gold)] opacity-0 transition-all duration-300 group-hover:opacity-100" />
                          )}
                        </div>
                        <h3 className="mt-2.5 font-display text-xl leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)]">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-body)]">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </>
                  );

                  return (
                    <motion.article
                      key={item._id}
                      initial={{ opacity: 0, y: 26 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ delay: (index % 3) * 0.08, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      className="group"
                    >
                      {item.link ? (
                        <a href={item.link} target="_blank" rel="noopener noreferrer" className="block">
                          {CardBody}
                        </a>
                      ) : (
                        CardBody
                      )}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------------------------ Talks */}
      {!loading && (
        <section className="section-padding border-t border-[var(--line-soft)] bg-[var(--bg-raised)]">
          <div className="container-custom">
            <SectionHeading
              eyebrow="Institutional talks"
              title="Addresses & Engagements"
              subtitle="Workshops, university addresses, and gatherings where Swami Ji has spoken"
            />

            {talks.length === 0 ? (
              <div className="py-16 text-center">
                <Presentation className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
                <p className="text-sm text-[var(--text-soft)]">
                  No talks have been published yet.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-4xl divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
                {talks.map((talk, index) => (
                  <motion.article
                    key={talk._id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ delay: (index % 6) * 0.05, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center gap-6 py-6"
                  >
                    {talk.image && (
                      <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-sunken)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={talk.image}
                          alt={talk.institution}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {talk.date && (
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-gold)]">
                          {formatDate(talk.date)}
                        </p>
                      )}
                      <h3 className="mt-1.5 font-display text-lg leading-snug text-[var(--text-strong)] md:text-xl">
                        {talk.institution}
                      </h3>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
