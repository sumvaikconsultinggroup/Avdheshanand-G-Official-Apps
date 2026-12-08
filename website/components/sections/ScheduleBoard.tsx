'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CalendarDays, Clock3, MapPin, Users, AlertCircle, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchData } from '@/lib/api';
import { SectionHeading } from '@/components/ui/SectionHeading';

type LocalizedText = {
  [key: string]: string | undefined;
  en?: string;
  hi?: string;
};

type TimeSlot = {
  startDate: string;
  endDate?: string;
  period?: string;
  slotCapacity?: number;
  bookedCount?: number;
  remainingCapacity?: number;
  isBlocked?: boolean;
};

type Schedule = {
  _id: string;
  month: string;
  locations: string;
  baseLocation?: 'Haridwar Ashram' | 'Delhi Ashram' | 'Other';
  publicTitle?: LocalizedText;
  publicLocation?: LocalizedText;
  publicNotes?: LocalizedText;
  changeNote?: string;
  dateRange?: string;
  appointment?: boolean;
  maxPeople?: number;
  totalCapacity?: number;
  remainingCapacity?: number;
  isBlocked?: boolean;
  slotStats?: TimeSlot[];
};

function pickLocalizedText(
  language: string | undefined,
  localized?: LocalizedText,
  fallback?: string
) {
  const code = language?.split('-')[0] || 'en';
  return localized?.[code] || localized?.en || localized?.hi || fallback || '';
}

export function ScheduleBoard() {
  const { t, i18n } = useTranslation('schedule');
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    fetchData<Schedule[]>('/schedule').then((data) => {
      if (!mounted) return;
      setSchedules(Array.isArray(data) ? data : []);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const groupedSchedules = useMemo(() => {
    const groups = new Map<string, Schedule[]>();
    schedules.forEach((schedule) => {
      const existing = groups.get(schedule.month) || [];
      existing.push(schedule);
      groups.set(schedule.month, existing);
    });
    return Array.from(groups.entries());
  }, [schedules]);

  return (
    <section className="section-padding grain relative overflow-hidden">
      <div className="container-custom relative z-10">
        <SectionHeading
          eyebrow={t('schedulePriorityEyebrow', 'Daily Darshan Schedule')}
          title={t('schedulePriorityTitle', 'Schedule comes first')}
          subtitle={t(
            'schedulePriorityDescription',
            'Delhi Ashram and Haridwar Ashram updates appear here first so devotees can plan around Swami Ji’s confirmed movement.'
          )}
          align="left"
        />

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
            <p className="text-sm text-[var(--text-soft)]">
              {t('loadingSchedules', 'Loading the latest schedule...')}
            </p>
          </div>
        ) : groupedSchedules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line-strong)] p-10 text-center text-sm text-[var(--text-soft)]">
            {t('noSchedules', 'No schedules are available right now.')}
          </div>
        ) : (
          <div className="space-y-16">
            {groupedSchedules.map(([month, items]) => (
              <div key={month}>
                {/* Month rule */}
                <div className="mb-8 flex items-center gap-5">
                  <h3 className="shrink-0 font-spiritual text-2xl italic text-[var(--brand-maroon)] md:text-3xl">
                    {month}
                  </h3>
                  <div className="hairline-solid flex-1" />
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  {items.map((schedule, index) => {
                    const title = pickLocalizedText(i18n.language, schedule.publicTitle, schedule.locations);
                    const location = pickLocalizedText(
                      i18n.language,
                      schedule.publicLocation,
                      schedule.locations
                    );
                    const notes = pickLocalizedText(i18n.language, schedule.publicNotes);

                    return (
                      <motion.article
                        key={schedule._id}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: '-40px' }}
                        transition={{ delay: (index % 2) * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="card-editorial p-7 md:p-8"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center rounded-full bg-[var(--brand-maroon)] px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f4ead8]">
                            {schedule.baseLocation || 'Ashram'}
                          </span>
                          {schedule.appointment ? (
                            <span
                              className={`inline-flex items-center rounded-full border px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                                schedule.isBlocked
                                  ? 'border-red-200 bg-red-50 text-red-700'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {schedule.isBlocked
                                ? t('fullyBooked', 'Appointments Full')
                                : t('appointmentsOpen', 'Appointments Open')}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-5 font-display text-2xl leading-snug text-[var(--text-strong)]">
                          {title}
                        </h3>

                        <div className="mt-5 space-y-3 border-t border-[var(--line-soft)] pt-5 text-sm text-[var(--text-body)]">
                          <div className="flex items-start gap-3">
                            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                            <span>{schedule.dateRange}</span>
                          </div>
                          <div className="flex items-start gap-3">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                            <span>{location}</span>
                          </div>
                          <div className="flex items-start gap-3">
                            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                            <span>
                              {t('availability', 'Availability')}: {schedule.remainingCapacity ?? schedule.maxPeople ?? 0}
                              {' / '}
                              {schedule.totalCapacity ?? schedule.maxPeople ?? 0}
                            </span>
                          </div>
                        </div>

                        {schedule.slotStats?.length ? (
                          <div className="mt-5 divide-y divide-[var(--line-soft)] rounded-xl border border-[var(--line-soft)] bg-[var(--bg-sunken)]/50">
                            {schedule.slotStats.map((slot) => (
                              <div
                                key={`${schedule._id}-${slot.startDate}`}
                                className="flex items-center justify-between gap-3 px-5 py-3.5"
                              >
                                <div>
                                  <p className="text-[13.5px] font-medium text-[var(--text-strong)]">
                                    {new Date(slot.startDate).toLocaleDateString(
                                      i18n.language?.startsWith('hi') ? 'hi-IN' : 'en-IN',
                                      {
                                        weekday: 'long',
                                        day: 'numeric',
                                        month: 'long',
                                        year: 'numeric',
                                      }
                                    )}
                                  </p>
                                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-soft)]">
                                    <Clock3 className="h-3 w-3" />
                                    {slot.period || t('dayWindow', 'Day schedule')}
                                  </p>
                                </div>
                                <div className="shrink-0 text-right text-xs font-semibold text-[var(--brand-maroon)]">
                                  {slot.remainingCapacity ?? slot.slotCapacity ?? 0} {t('openSlots', 'open')}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        {schedule.changeNote ? (
                          <div className="mt-5 flex gap-3 rounded-xl border border-amber-300/40 bg-amber-50/80 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{schedule.changeNote}</span>
                          </div>
                        ) : null}

                        {notes ? (
                          <p className="mt-5 text-sm leading-relaxed text-[var(--text-body)]">{notes}</p>
                        ) : null}
                      </motion.article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-14 flex flex-wrap gap-4">
          <Link href="/live" className="btn-primary">
            {t('viewLive', 'View Live Updates')}
          </Link>
          <Link href="/contact" className="btn-secondary">
            {t('contactSevaTeam', 'Contact Seva Team')}
          </Link>
        </div>
      </div>
    </section>
  );
}
