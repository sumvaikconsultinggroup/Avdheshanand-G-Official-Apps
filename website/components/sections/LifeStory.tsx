'use client';

import { motion } from 'framer-motion';
import { Star, Mountain, BookOpen, Flame, Crown, Globe } from 'lucide-react';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useTranslation } from 'react-i18next';

const milestoneKeys = [
  { key: 'divineBirth', Icon: Star },
  { key: 'callOfHimalayas', Icon: Mountain },
  { key: 'gurusGrace', Icon: BookOpen },
  { key: 'sacredRenunciation', Icon: Flame },
  { key: 'ascendingSeat', Icon: Crown },
  { key: 'worldInService', Icon: Globe },
];

export function LifeStory() {
  const { t } = useTranslation('home');

  return (
    <section id="life-story" className="section-padding grain relative overflow-hidden">
      {/* Watermark */}
      <span
        aria-hidden
        className="pointer-events-none absolute right-[-4rem] top-32 select-none font-display text-[18rem] leading-none text-[#58151f]/[0.03]"
      >
        १९६२
      </span>

      <div className="container-custom relative">
        <SectionHeading
          eyebrow="The journey"
          title={t('lifeStory.title')}
          subtitle={t('lifeStory.subtitle')}
        />

        <div className="relative mx-auto max-w-4xl">
          {/* Spine */}
          <div
            aria-hidden
            className="absolute bottom-0 left-[19px] top-2 w-px bg-gradient-to-b from-[var(--line-gold)] via-[var(--line-soft)] to-transparent md:left-1/2"
          />

          <ol className="space-y-14 md:space-y-20">
            {milestoneKeys.map((milestone, index) => {
              const isLeft = index % 2 === 0;
              return (
                <motion.li
                  key={milestone.key}
                  initial={{ opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative flex gap-8 pl-14 md:w-1/2 md:pl-0 ${
                    isLeft
                      ? 'md:mr-auto md:pr-16 md:text-right'
                      : 'md:ml-auto md:pl-16'
                  }`}
                >
                  {/* Node */}
                  <span
                    aria-hidden
                    className={`absolute top-1.5 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line-gold)] bg-[var(--bg-raised)] left-0 ${
                      isLeft
                        ? 'md:left-auto md:-right-5'
                        : 'md:-left-5'
                    }`}
                  >
                    <milestone.Icon className="h-4 w-4 text-[var(--brand-gold)]" />
                  </span>

                  <div>
                    <p className="font-spiritual text-3xl italic leading-none text-[var(--brand-gold)] md:text-4xl">
                      {t(`lifeStory.milestones.${milestone.key}.year`)}
                    </p>
                    <h3 className="mt-3 font-display text-xl leading-snug text-[var(--text-strong)] md:text-2xl">
                      {t(`lifeStory.milestones.${milestone.key}.title`)}
                    </h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-body)]">
                      {t(`lifeStory.milestones.${milestone.key}.description`)}
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>

          {/* Closing mark */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.3 }}
            className="mt-16 flex justify-center"
          >
            <span className="font-sanskrit text-2xl text-[var(--brand-gold)]/60">ॐ</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
