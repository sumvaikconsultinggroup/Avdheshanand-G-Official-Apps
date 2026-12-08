'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import Image from 'next/image';
import { ArrowRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.2 } },
};

const rise = {
  hidden: { opacity: 0, y: 34 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } },
};

export function Hero() {
  const { t } = useTranslation('home');
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const portraitY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : 60]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, shouldReduceMotion ? 0 : -40]);

  return (
    <section
      ref={containerRef}
      className="grain relative overflow-hidden border-b border-[var(--line-soft)]"
    >
      {/* Ambient glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 right-[8%] h-[34rem] w-[34rem] rounded-full bg-[#c99b3f]/[0.14] blur-[130px]" />
        <div className="absolute bottom-0 left-[-10%] h-[26rem] w-[26rem] rounded-full bg-[#bd5a1e]/[0.07] blur-[120px]" />
      </div>

      {/* Watermark */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[-2rem] top-24 select-none font-sanskrit text-[20rem] leading-none text-[#58151f]/[0.03]"
      >
        ॐ
      </span>

      <div className="container-wide relative">
        <div className="grid min-h-[92vh] items-center gap-14 pb-16 pt-32 md:pt-36 lg:grid-cols-[1.05fr,0.95fr] lg:gap-8 lg:pb-0 lg:pt-24">
          {/* ------------------------------------------------ Copy */}
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            style={{ y: contentY }}
            className="relative z-10 lg:pr-8"
          >
            <motion.p variants={rise} className="eyebrow">
              {t('hero.badge')}
            </motion.p>

            <motion.h1 variants={rise} className="heading-display fluid-text-5xl mt-7 text-balance">
              <span className="block">{t('hero.titleLine1')}</span>
              <span className="mt-1 block font-spiritual italic text-gradient-gold">
                {t('hero.titleLine2')}
              </span>
            </motion.h1>

            <motion.p variants={rise} className="lead-serif mt-7 max-w-xl">
              {t('hero.subtitle')}
            </motion.p>

            <motion.div variants={rise} className="mt-10 flex flex-wrap items-center gap-4">
              <Link href="#core-teachings" className="btn-primary">
                {t('hero.ctaExplore')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/live" className="group inline-flex items-center gap-3 px-2 py-3 text-sm font-semibold text-[var(--text-strong)]">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[var(--line-strong)] transition-colors duration-300 group-hover:border-[var(--brand-gold)]">
                  <Play className="h-4 w-4 fill-current text-[var(--brand-maroon)]" />
                  <span className="absolute inset-0 rounded-full border border-[var(--line-gold)] opacity-0 transition-all duration-500 group-hover:scale-125 group-hover:opacity-100" />
                </span>
                <span className="link-underline">{t('hero.ctaWatch')}</span>
              </Link>
            </motion.div>

            {/* Blessing strip */}
            <motion.div variants={rise} className="mt-14 max-w-xl border-t border-[var(--line-soft)] pt-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--brand-gold)]">
                {t('hero.blessing')}
              </p>
              <p className="text-sanskrit mt-3 text-[15px] text-[var(--text-body)]">
                {t('hero.shloka')}
              </p>
            </motion.div>
          </motion.div>

          {/* ------------------------------------------------ Portrait */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
            className="relative mx-auto w-full max-w-[300px] pb-4 sm:max-w-[380px] lg:max-w-[460px] lg:self-end lg:pb-0"
          >
            {/* Temple arch frame */}
            <div className="relative aspect-[3/4.1] overflow-hidden rounded-t-[999px] lg:rounded-b-none rounded-b-3xl">
              <motion.div style={{ y: portraitY }} className="absolute inset-0 scale-[1.12]">
                <Image
                  src="/assets/Prabhushree ji 01_.webp"
                  alt="His Holiness Swami Avdheshanand Giri Ji Maharaj"
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 40vw"
                  className="object-cover object-top"
                />
              </motion.div>
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_62%,rgba(29,14,17,0.32)_100%)]" />
            </div>

            {/* Concentric hairline arches */}
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-4 rounded-t-[999px] rounded-b-3xl border border-[var(--line-gold)] lg:rounded-b-none lg:border-b-0"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-9 hidden rounded-t-[999px] border border-[var(--line-soft)] lg:block lg:rounded-b-none lg:border-b-0"
            />

            {/* Title card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="absolute -left-6 bottom-14 hidden max-w-[240px] rounded-2xl border border-[var(--line-soft)] bg-[var(--bg-raised)]/95 p-5 shadow-[var(--shadow-card)] backdrop-blur-sm md:block lg:-left-16"
            >
              <p className="font-sanskrit text-lg leading-none text-[var(--brand-gold)]">॥ श्री ॥</p>
              <p className="mt-3 font-display text-[15px] leading-snug text-[var(--text-strong)]">
                Acharya Mahamandaleshwar, Juna Akhara
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-soft)]">
                President, Hindu Dharma Acharya Sabha
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 1 }}
        aria-hidden
        className="pointer-events-none absolute bottom-8 left-1/2 hidden -translate-x-1/2 lg:block"
      >
        <motion.div
          animate={shouldReduceMotion ? undefined : { y: [0, 8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="h-12 w-px bg-gradient-to-b from-transparent via-[var(--brand-gold)]/60 to-transparent"
        />
      </motion.div>
    </section>
  );
}
