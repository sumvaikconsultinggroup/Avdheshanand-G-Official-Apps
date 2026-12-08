'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { Droplets, Leaf, GraduationCap, School, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const initiativeKeys = [
  { key: 'shivganga', impactNumber: 5000, impactSuffix: '+', icon: Droplets },
  { key: 'greenKumbh', impactNumber: null, impactSuffix: '', icon: Leaf },
  { key: 'futureSkilling', impactNumber: 2000, impactSuffix: '+', icon: GraduationCap },
  { key: 'bhopalVidyaPeeth', impactNumber: null, impactSuffix: '', icon: School },
];

function CounterAnimation({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  useEffect(() => {
    if (isInView && target > 0) {
      const duration = 2000;
      const steps = 60;
      const increment = target / steps;
      let current = 0;

      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          setCount(target);
          clearInterval(timer);
        } else {
          setCount(Math.floor(current));
        }
      }, duration / steps);

      return () => clearInterval(timer);
    }
  }, [isInView, target]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

export function Initiatives() {
  const { t } = useTranslation('home');

  return (
    <section id="initiatives" className="section-padding grain relative overflow-hidden">
      <div className="container-custom">
        <SectionHeading
          eyebrow="Seva in action"
          title={t('initiatives.title')}
          subtitle={t('initiatives.subtitle')}
        />

        <div className="mx-auto max-w-5xl divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
          {initiativeKeys.map((initiative, index) => {
            const IconComponent = initiative.icon;
            const title = t(`initiatives.${initiative.key}.title`);
            const location = t(`initiatives.${initiative.key}.location`);
            const description = t(`initiatives.${initiative.key}.description`);
            const impactLabel = t(`initiatives.${initiative.key}.impactLabel`);
            return (
              <motion.article
                key={initiative.key}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: index * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="group grid gap-5 py-9 transition-colors duration-500 md:grid-cols-[72px,1.1fr,1.5fr,0.8fr] md:items-center md:gap-8 md:py-10"
              >
                {/* Index + icon */}
                <div className="flex items-center gap-5 md:block">
                  <span className="font-display text-sm tracking-[0.2em] text-[var(--text-faint)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <IconComponent className="h-5 w-5 text-[var(--brand-gold)] md:mt-3" />
                </div>

                {/* Title + location */}
                <div>
                  <h3 className="font-display text-2xl leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)]">
                    {title}
                  </h3>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[var(--text-soft)]">
                    <MapPin className="h-3 w-3 text-[var(--brand-gold)]" />
                    {location}
                  </p>
                </div>

                {/* Description */}
                <p className="text-[14.5px] leading-relaxed text-[var(--text-body)]">
                  {description}
                </p>

                {/* Impact */}
                <div className="md:text-right">
                  {initiative.impactNumber !== null ? (
                    <>
                      <p className="font-display text-3xl text-[var(--brand-maroon)]">
                        <CounterAnimation
                          target={initiative.impactNumber}
                          suffix={initiative.impactSuffix}
                        />
                      </p>
                      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[var(--text-soft)]">
                        {impactLabel}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-medium uppercase tracking-[0.16em] leading-relaxed text-[var(--text-soft)]">
                      {impactLabel}
                    </p>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
