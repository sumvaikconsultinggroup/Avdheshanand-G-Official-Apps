'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import api from '@/lib/api';
import { useTranslation } from 'react-i18next';

interface Vichar {
  titleHindi: string;
  titleEnglish: string;
  contentHindi: string;
  contentEnglish: string;
  source?: string;
  date: string;
}

export default function DailyVichar() {
  const { i18n } = useTranslation();
  const [vichar, setVichar] = useState<Vichar | null>(null);

  useEffect(() => {
    const fetchVichar = async () => {
      try {
        const res = await api.get('/daily-vichar/today');
        const payload = (res.data as any)?.data || res.data;
        if (payload) setVichar(payload);
      } catch {
        setVichar(null);
      }
    };

    fetchVichar();
  }, []);

  const content = useMemo(() => {
    if (!vichar) return null;
    const isHindi = i18n.language?.startsWith('hi');
    return {
      title: isHindi ? vichar.titleHindi : vichar.titleEnglish,
      body: isHindi ? vichar.contentHindi : vichar.contentEnglish,
    };
  }, [i18n.language, vichar]);

  if (!vichar || !content) return null;

  const dateLabel = new Date(vichar.date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="relative py-20 md:py-28">
      <div className="container-custom">
        <motion.figure
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="eyebrow eyebrow-center">Daily reflection · {dateLabel}</p>

          <span
            aria-hidden
            className="mt-8 block font-display text-7xl leading-[0.5] text-[var(--brand-gold)]/50"
          >
            “
          </span>

          <blockquote className="mt-4">
            <p className="font-spiritual fluid-text-xl italic leading-[1.5] text-[var(--text-strong)] text-balance">
              {content.body}
            </p>
          </blockquote>

          <figcaption className="mt-9">
            <span className="mx-auto block h-px w-14 bg-[var(--line-gold)]" />
            <p className="mt-5 font-display text-base tracking-wide text-[var(--brand-maroon)]">
              {content.title}
            </p>
            {vichar.source && (
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--text-soft)]">
                {vichar.source}
              </p>
            )}
          </figcaption>
        </motion.figure>
      </div>
    </section>
  );
}
