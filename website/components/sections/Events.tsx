'use client';

import { motion } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { Calendar, MapPin, ArrowRight, Users, Loader2, Clock } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useTranslation } from 'react-i18next';

// Fallback events data
const fallbackEvents = [
  {
    id: 1,
    title: 'Satsang & Meditation',
    date: 'Every Sunday',
    time: '6:00 AM - 8:00 AM',
    location: 'Kankhal Ashram, Haridwar',
    description: 'Weekly gathering for spiritual discourse and guided meditation.',
    attendees: '200+',
  },
  {
    id: 2,
    title: 'Vedanta Discourse',
    date: 'January 15, 2025',
    time: '5:00 PM - 7:00 PM',
    location: 'Delhi Ashram',
    description: 'Deep dive into the philosophy of Advaita Vedanta.',
    attendees: '500+',
  },
  {
    id: 3,
    title: 'Youth Spiritual Camp',
    date: 'February 1-7, 2025',
    time: 'Full Day',
    location: 'Haridwar',
    description: 'A transformative week-long program for young seekers.',
    attendees: '100+',
  },
];

interface EventItem {
  _id?: string;
  id?: string | number;
  title?: string;
  eventName?: string;
  date?: string;
  eventDate?: string;
  startDate?: string;
  time?: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  eventLocation?: string;
  venue?: string;
  description?: string;
  eventImage?: string;
  attendees?: string;
  attendeeCount?: number;
  registeredUsers?: unknown[];
}

interface EventsProps {
  events?: EventItem[];
}

export function Events({ events: propEvents }: EventsProps) {
  const { t } = useTranslation('schedule');
  const { t: tCommon } = useTranslation('common');
  const [events, setEvents] = useState<EventItem[]>(propEvents || []);
  const [loading, setLoading] = useState(!propEvents);

  useEffect(() => {
    if (propEvents && propEvents.length > 0) {
      setEvents(propEvents);
      setLoading(false);
      return;
    }

    // Try to fetch from events API first, then schedule
    api.get('/events')
      .then(r => {
        const data = r.data?.data || r.data || [];
        if (data.length > 0) {
          setEvents(data);
        } else {
          // Fallback to schedule API
          return api.get('/schedule').then(r2 => {
            const scheduleData = r2.data?.data || r2.data || [];
            setEvents(scheduleData.length > 0 ? scheduleData : fallbackEvents);
          });
        }
      })
      .catch(() => {
        setEvents(fallbackEvents);
      })
      .finally(() => setLoading(false));
  }, [propEvents]);

  const getTitle = (event: EventItem) => event.title || event.eventName || 'Upcoming Event';

  const formatDate = (event: EventItem) => {
    if (event.date) return event.date;
    const rawDate = event.eventDate || event.startDate;
    if (rawDate) {
      try {
        const parsed = new Date(rawDate);
        if (Number.isNaN(parsed.getTime())) return rawDate;
        return parsed.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });
      } catch {
        return rawDate;
      }
    }
    return 'TBD';
  };

  const formatTime = (event: EventItem) => {
    if (event.time) return event.time;
    if (event.startTime && event.endTime) {
      return `${event.startTime} - ${event.endTime}`;
    }
    if (event.startTime) return event.startTime;
    return '';
  };

  const getLocation = (event: EventItem) => {
    return event.location || event.eventLocation || event.venue || 'TBD';
  };

  const getAttendees = (event: EventItem) => {
    if (event.attendees) return event.attendees;
    if (event.attendeeCount) return `${event.attendeeCount}+`;
    if (event.registeredUsers?.length) return `${event.registeredUsers.length}`;
    return '';
  };

  return (
    <section id="events" className="section-padding grain relative overflow-hidden border-y border-[var(--line-soft)] bg-[var(--bg-sunken)]/50">
      <div className="container-custom">
        <SectionHeading
          eyebrow="Gatherings"
          title={t('upcomingEvents')}
          subtitle={t('hero.subtitle')}
        />

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
            <p className="text-sm text-[var(--text-soft)]">{tCommon('loading')}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && events.length === 0 && (
          <div className="py-20 text-center">
            <Calendar className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
            <h3 className="font-display text-2xl text-[var(--text-strong)]">{t('noEvents')}</h3>
          </div>
        )}

        {/* Events Grid */}
        {!loading && events.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event, index) => (
              <motion.article
                key={event._id || event.id || index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: (index % 3) * 0.1, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="card-editorial group flex flex-col p-7"
              >
                {/* Date line */}
                <div className="flex items-start justify-between gap-4 border-b border-[var(--line-soft)] pb-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--brand-gold)]">
                      {formatDate(event)}
                    </p>
                    {formatTime(event) && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--text-soft)]">
                        <Clock className="h-3 w-3" />
                        {formatTime(event)}
                      </p>
                    )}
                  </div>
                  <Calendar className="h-5 w-5 text-[var(--brand-gold)]/70" />
                </div>

                {/* Title + description */}
                <h3 className="mt-5 font-display text-[1.35rem] leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)]">
                  {getTitle(event)}
                </h3>
                <p className="mt-3 flex-grow text-sm leading-relaxed text-[var(--text-body)]">
                  {event.description || ''}
                </p>

                {/* Meta */}
                <div className="mt-6 flex items-center justify-between text-xs text-[var(--text-soft)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                    {getLocation(event)}
                  </span>
                  {getAttendees(event) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                      {getAttendees(event)}
                    </span>
                  )}
                </div>

                {/* CTA */}
                <Link
                  href="/schedule"
                  className="link-underline mt-6 inline-flex items-center gap-2 self-start text-sm font-semibold text-[var(--brand-maroon)]"
                >
                  {t('registerNow')}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.article>
            ))}
          </div>
        )}

        {/* View All Events */}
        {!loading && events.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="mt-14 text-center"
          >
            <Link href="/schedule" className="btn-primary">
              {tCommon('viewAll')} {t('upcomingEvents')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}
