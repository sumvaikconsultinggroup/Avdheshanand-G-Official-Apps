'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  centered?: boolean;
  align?: 'left' | 'center';
  className?: string;
  eyebrow?: string;
}

export function SectionHeading({
  title,
  subtitle,
  centered = true,
  align,
  className,
  eyebrow,
}: SectionHeadingProps) {
  const isCentered = align ? align === 'center' : centered;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-12 md:mb-16', isCentered && 'text-center', className)}
    >
      {eyebrow && (
        <p className={cn('eyebrow mb-5', isCentered && 'eyebrow-center')}>{eyebrow}</p>
      )}
      <h2 className="heading-display fluid-text-3xl text-balance">{title}</h2>
      {subtitle && (
        <p
          className={cn(
            'lead-serif mt-5 max-w-2xl text-balance',
            isCentered && 'mx-auto'
          )}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
