'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  highlight?: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  tone?: 'light' | 'dark';
  align?: 'left' | 'center';
}

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
};

export function PageHero({
  eyebrow,
  title,
  highlight,
  subtitle,
  icon: _icon,
  actions,
  tone = 'light',
  align = 'center',
}: PageHeroProps) {
  const isDark = tone === 'dark';
  const isCentered = align === 'center';

  return (
    <section
      className={cn(
        'relative overflow-hidden',
        isDark ? 'bg-night-section grain' : 'grain border-b border-[var(--line-soft)]'
      )}
    >
      {/* Quiet radial glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            'absolute -top-40 h-[28rem] w-[28rem] rounded-full blur-[120px]',
            isCentered ? 'left-1/2 -translate-x-1/2' : '-left-20',
            isDark ? 'bg-[#c99b3f]/[0.08]' : 'bg-[#c99b3f]/[0.12]'
          )}
        />
      </div>

      {/* Watermark Om */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute -right-6 top-1/2 -translate-y-1/2 select-none font-sanskrit text-[16rem] leading-none md:text-[22rem]',
          isDark ? 'text-white/[0.03]' : 'text-[#58151f]/[0.035]'
        )}
      >
        ॐ
      </span>

      <div className="container-custom relative pb-16 pt-32 md:pb-24 md:pt-44">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className={cn('max-w-4xl', isCentered ? 'mx-auto text-center' : 'text-left')}
        >
          {eyebrow && (
            <motion.p
              variants={itemVariants}
              className={cn('eyebrow mb-6', isCentered && 'eyebrow-center', isDark && 'text-[var(--brand-gold-bright)]')}
            >
              {eyebrow}
            </motion.p>
          )}

          <motion.h1
            variants={itemVariants}
            className={cn(
              'heading-display fluid-text-4xl text-balance',
              isDark && 'text-[var(--text-inverse)]'
            )}
          >
            <span>{title}</span>
            {highlight && (
              <>
                {' '}
                <span className="font-spiritual italic text-gradient-gold">{highlight}</span>
              </>
            )}
          </motion.h1>

          {subtitle && (
            <motion.p
              variants={itemVariants}
              className={cn(
                'lead-serif mt-6 max-w-2xl text-balance',
                isCentered && 'mx-auto',
                isDark && 'text-white/60'
              )}
            >
              {subtitle}
            </motion.p>
          )}

          {actions && (
            <motion.div
              variants={itemVariants}
              className={cn('mt-10 flex flex-wrap gap-3.5', isCentered && 'justify-center')}
            >
              {actions}
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Bottom hairline flourish */}
      <div className="container-custom relative pb-0">
        <div className={cn('hairline', isDark && 'opacity-60')} />
      </div>
    </section>
  );
}
