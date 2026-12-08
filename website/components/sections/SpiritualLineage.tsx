'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';

const lineageNodes = [
  {
    title: 'Bhagavan Dattatreya',
    subtitle: 'The Primordial Guru',
    description:
      'Revered as the divine trinity of Brahma, Vishnu, and Maheshwara, Lord Dattatreya is the Adi Guru of the Nath and Akhara traditions, from whom the eternal stream of spiritual knowledge flows.',
    image: '/assets/lord-dakshinamurthy.jpg',
  },
  {
    title: 'Adi Shankaracharya',
    subtitle: 'The Supreme Teacher',
    description:
      'In the 8th century, Adi Shankaracharya revived Sanatan Dharma and established the Dashanami monastic tradition — ten orders of monks to preserve Vedantic wisdom for all ages.',
    image: '/assets/sankaracharya.jpg',
  },
  {
    title: 'Juna Akhara',
    subtitle: 'The Ancient Order',
    description:
      'One of the oldest and most revered monastic orders in Hinduism, comprising 52 sub-lineages and over 500,000 sadhus worldwide. For centuries, it has stood as the guardian of Sanatan Dharma.',
    image: '/assets/kumbh_img.jpg',
  },
  {
    title: 'Swami Avdheshanand Giri Ji',
    subtitle: 'Acharya Mahamandaleshwar',
    description:
      "The present-day torchbearer of this ancient lineage, guiding the world's largest monastic order with wisdom, compassion, and an unwavering commitment to Truth.",
    image: '/assets/Prabhushree ji 01_.webp',
  },
];

export function SpiritualLineage() {
  return (
    <section id="lineage" className="bg-night-section grain section-padding relative overflow-hidden">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[46rem] -translate-x-1/2 rounded-full bg-[#c99b3f]/[0.07] blur-[130px]"
      />

      <div className="container-custom relative">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-14 text-center md:mb-20"
        >
          <p className="eyebrow eyebrow-center text-[var(--brand-gold-bright)]">Parampara</p>
          <h2 className="heading-display fluid-text-3xl mt-5 text-balance text-[var(--text-inverse)]">
            An Ancient Lineage of Wisdom
          </h2>
          <p className="lead-serif mx-auto mt-5 max-w-2xl text-balance text-white/55">
            Carrying the torch of Sanatan Dharma through millennia
          </p>
        </motion.div>

        {/* Lineage chain */}
        <div className="relative">
          {/* Connecting line */}
          <div
            aria-hidden
            className="absolute left-[44px] top-0 h-full w-px bg-gradient-to-b from-transparent via-[#c99b3f]/40 to-transparent md:left-0 md:top-[88px] md:h-px md:w-full md:bg-gradient-to-r"
          />

          <div className="grid gap-12 md:grid-cols-4 md:gap-8">
            {lineageNodes.map((node, index) => (
              <motion.div
                key={node.title}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: index * 0.14, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex gap-6 md:flex-col md:items-center md:gap-0 md:text-center"
              >
                {/* Portrait */}
                <div className="relative z-10 shrink-0">
                  <div className="relative h-[88px] w-[88px] overflow-hidden rounded-full ring-1 ring-[#c99b3f]/50 ring-offset-4 ring-offset-[#241214] md:h-[176px] md:w-[176px]">
                    <Image
                      src={node.image}
                      alt={node.title}
                      fill
                      sizes="(max-width: 768px) 88px, 176px"
                      className="object-cover"
                    />
                  </div>
                  <span
                    aria-hidden
                    className="absolute -bottom-1 left-1/2 hidden -translate-x-1/2 rounded-full bg-[#241214] px-2 font-sanskrit text-sm text-[var(--brand-gold-bright)] md:block"
                  >
                    ॐ
                  </span>
                </div>

                {/* Copy */}
                <div className="md:mt-8">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-gold-bright)]/80">
                    {node.subtitle}
                  </p>
                  <h3 className="mt-2 font-display text-xl leading-snug text-[var(--text-inverse)]">
                    {node.title}
                  </h3>
                  <p className="mt-3 text-[13.5px] leading-relaxed text-white/50">
                    {node.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
