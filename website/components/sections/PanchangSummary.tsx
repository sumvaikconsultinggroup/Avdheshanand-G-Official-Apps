'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, MapPin, Star } from 'lucide-react';
import Link from 'next/link';
import api from '@/lib/api';

interface PanchangSummaryData {
  locationName?: string;
  tithi?: {
    name?: string;
    paksha?: string;
  };
  nakshatra?: {
    name?: string;
  };
}

interface FestivalItem {
  name: string;
  date: string;
}

function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

const cells = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const cell = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

export default function PanchangSummary() {
  const [panchang, setPanchang] = useState<PanchangSummaryData | null>(null);
  const [nextFestival, setNextFestival] = useState<FestivalItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [panchangRes, festivalRes] = await Promise.allSettled([
          api.get('/panchang/today?lat=29.9457&lng=78.1642&city=Haridwar'),
          api.get('/panchang/festivals?upcoming=true&limit=1'),
        ]);

        if (panchangRes.status === 'fulfilled') {
          setPanchang((panchangRes.value.data as any)?.data || panchangRes.value.data);
          setError(null);
        } else {
          setError('Panchang service is currently unavailable.');
        }

        if (festivalRes.status === 'fulfilled') {
          const festivals = (festivalRes.value.data as any)?.data || festivalRes.value.data || [];
          if (Array.isArray(festivals) && festivals.length > 0) {
            setNextFestival(festivals[0]);
          }
        }
      } catch {
        setError('Panchang service is currently unavailable.');
      }
    };

    fetchData();
  }, []);

  if (!panchang && !error) return null;

  const festivalDays = nextFestival ? daysUntil(nextFestival.date) : null;

  const entries = [
    {
      icon: MapPin,
      label: 'Location',
      value: panchang?.locationName || 'Haridwar',
      detail: 'Sunrise-anchored calculations',
    },
    {
      icon: Star,
      label: 'Tithi · Nakshatra',
      value: panchang?.tithi?.name || 'Unavailable',
      detail: panchang?.nakshatra?.name
        ? `Nakshatra — ${panchang.nakshatra.name}`
        : error || 'Awaiting live data',
    },
    {
      icon: CalendarDays,
      label: 'Next observance',
      value: nextFestival?.name || 'No festival loaded',
      detail:
        festivalDays === null
          ? 'Syncing observances'
          : festivalDays === 0
            ? 'Today'
            : `In ${festivalDays} day${festivalDays === 1 ? '' : 's'}`,
    },
  ];

  return (
    <section className="border-y border-[var(--line-soft)] bg-[var(--bg-sunken)]/60 py-14 md:py-16">
      <div className="container-custom">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr,1.6fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">Panchang</p>
            <h2 className="heading-display mt-5 text-3xl md:text-4xl">
              Today&rsquo;s sacred almanac
            </h2>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[var(--text-body)]">
              Live tithi, nakshatra, and upcoming observances — computed for daily
              sadhana and planning.
            </p>
            <Link
              href="/panchang"
              className="link-underline mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-maroon)]"
            >
              View full Panchang
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            variants={cells}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-80px' }}
            className="grid divide-y divide-[var(--line-soft)] overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-[var(--bg-raised)] sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            {entries.map((entry) => (
              <motion.div key={entry.label} variants={cell} className="p-6 md:p-7">
                <div className="flex items-center gap-2.5 text-[var(--brand-gold)]">
                  <entry.icon className="h-4 w-4" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.26em]">
                    {entry.label}
                  </span>
                </div>
                <p className="mt-4 font-display text-xl leading-tight text-[var(--text-strong)]">
                  {entry.value}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-soft)]">
                  {entry.detail}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
