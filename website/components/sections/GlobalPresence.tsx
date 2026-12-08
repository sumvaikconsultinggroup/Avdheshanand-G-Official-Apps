'use client';

import { motion, useInView } from 'framer-motion';
import { useRef, useEffect, useState } from 'react';

interface Stat {
  value: string;
  numericValue: number;
  suffix: string;
  label: string;
}

interface Engagement {
  year: string;
  title: string;
  description: string;
}

const stats: Stat[] = [
  { value: '100,000+', numericValue: 100000, suffix: '+', label: 'Sannyasins Initiated' },
  { value: '500,000+', numericValue: 500000, suffix: '+', label: 'Monks in Juna Akhara' },
  { value: '50+', numericValue: 50, suffix: '+', label: 'Books Published' },
  { value: '1,000+', numericValue: 1000, suffix: '+', label: 'Video Discourses' },
  { value: '30+', numericValue: 30, suffix: '+', label: 'Countries Reached' },
  { value: '1.5M+', numericValue: 1500000, suffix: '+', label: 'Facebook Followers' },
];

const engagements: Engagement[] = [
  {
    year: '2022',
    title: 'International Yoga Day, Times Square',
    description:
      'Led global Yoga Day celebrations at the iconic Times Square, New York — bringing Vedantic wisdom to the heart of the Western world.',
  },
  {
    year: '2025',
    title: 'Maha Kumbh Mela Leadership',
    description:
      "Presided over the sacred Amrit Snan ceremonies at Prayagraj, guiding millions of devotees in the world's largest spiritual gathering.",
  },
  {
    year: '2008',
    title: 'Hindu Renaissance Award',
    description:
      "Honored as 'Hindu of the Year' by Hinduism Today magazine for extraordinary contributions to the revival and global spread of Sanatan Dharma.",
  },
  {
    year: '2019',
    title: 'Champions of Change',
    description:
      'Recognized for transformative social impact through spiritual leadership, education initiatives, and community development programs across India.',
  },
];

function AnimatedCounter({ value, suffix, isInView }: { value: number; suffix: string; isInView: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;

    const duration = 2000;
    const steps = 60;
    const stepDuration = duration / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(value * easeOut));

      if (currentStep >= steps) {
        clearInterval(timer);
        setCount(value);
      }
    }, stepDuration);

    return () => clearInterval(timer);
  }, [value, isInView]);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return num.toLocaleString();
    }
    return num.toString();
  };

  return (
    <span className="tabular-nums">
      {formatNumber(count)}
      {suffix}
    </span>
  );
}

export function GlobalPresence() {
  const statsRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(statsRef, { once: true, margin: '-100px' });

  return (
    <section id="global-presence" className="bg-night-section grain section-padding relative overflow-hidden">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-[26rem] w-[44rem] -translate-x-1/2 rounded-full bg-[#c99b3f]/[0.08] blur-[120px]"
      />

      <div className="container-custom relative z-10">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-14 text-center md:mb-20"
        >
          <p className="eyebrow eyebrow-center text-[var(--brand-gold-bright)]">Reach & recognition</p>
          <h2 className="heading-display fluid-text-3xl mt-5 text-balance text-[var(--text-inverse)]">
            A Global Spiritual Journey
          </h2>
          <p className="lead-serif mx-auto mt-5 max-w-2xl text-balance text-white/55">
            From the Himalayas to the world stage
          </p>
        </motion.div>

        {/* Stats — ledger grid */}
        <div
          ref={statsRef}
          className="mb-16 grid grid-cols-2 border-l border-t border-white/[0.08] md:mb-24 lg:grid-cols-3"
        >
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.8 }}
              className="border-b border-r border-white/[0.08] px-6 py-9 text-center md:px-8 md:py-12"
            >
              <p className="font-display text-3xl text-[#ecd9ae] md:text-5xl">
                <AnimatedCounter value={stat.numericValue} suffix={stat.suffix} isInView={isInView} />
              </p>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/40">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Milestones */}
        <div className="mx-auto max-w-4xl divide-y divide-white/[0.08]">
          {engagements.map((engagement, index) => (
            <motion.article
              key={engagement.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: index * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="group grid gap-3 py-8 md:grid-cols-[110px,1fr] md:gap-10"
            >
              <p className="font-spiritual text-3xl italic leading-none text-[var(--brand-gold-bright)]/80">
                {engagement.year}
              </p>
              <div>
                <h3 className="font-display text-xl text-[var(--text-inverse)] transition-colors duration-300 group-hover:text-[#ecd9ae] md:text-2xl">
                  {engagement.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-white/45 md:text-[15px]">
                  {engagement.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
