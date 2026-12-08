'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { SectionHeading } from '../ui/SectionHeading';
import { useTranslation } from 'react-i18next';

const teachingKeys = [
  { key: 'meditation', image: '/newassets/meditation.webp' },
  { key: 'advaita', image: '/newassets/vedant.webp' },
  { key: 'consciousLiving', image: '/newassets/conscious.webp' },
  { key: 'seva', image: '/newassets/service.webp' },
];

const grid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const item = {
  hidden: { opacity: 0, y: 32 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } },
};

export function CoreTeachings() {
  const { t } = useTranslation('home');

  return (
    <section
      id="core-teachings"
      className="section-padding relative overflow-hidden border-y border-[var(--line-soft)] bg-[var(--bg-raised)]"
    >
      <div className="container-wide relative">
        <SectionHeading
          eyebrow="Pillars of the path"
          title={t('coreTeachings.title')}
          subtitle={t('coreTeachings.subtitle')}
        />

        <motion.div
          variants={grid}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {teachingKeys.map((teaching, index) => {
            const title = t(`coreTeachings.${teaching.key}.title`);
            const tagline = t(`coreTeachings.${teaching.key}.tagline`);
            const description = t(`coreTeachings.${teaching.key}.description`);
            return (
              <motion.article
                key={teaching.key}
                variants={item}
                className="group card-editorial flex h-full flex-col"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={teaching.image}
                    alt={title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(29,14,17,0.0)_45%,rgba(29,14,17,0.55)_100%)]" />
                  <span className="absolute left-5 top-5 font-display text-sm tracking-[0.2em] text-white/80">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <p className="absolute bottom-4 left-5 right-5 font-spiritual text-sm italic text-white/85">
                    {tagline}
                  </p>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-display text-xl leading-snug text-[var(--text-strong)]">
                    {title}
                  </h3>
                  <span className="mt-4 block h-px w-10 bg-[var(--line-gold)] transition-[width] duration-500 group-hover:w-16" />
                  <p className="mt-4 text-sm leading-relaxed text-[var(--text-body)]">
                    {description}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
