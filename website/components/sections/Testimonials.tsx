'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useCallback } from 'react';
import { SectionHeading } from '../ui/SectionHeading';

const testimonials = [
  {
    id: 1,
    name: 'Dr. Ramesh Sharma',
    location: 'Haridwar',
    quote:
      "Swami Ji's discourses on Advaita Vedanta have transformed my understanding of life. His ability to make ancient wisdom accessible to modern seekers is truly remarkable.",
  },
  {
    id: 2,
    name: 'Priya Mehta',
    location: 'Mumbai',
    quote:
      "Attending the Satsang at Kankhal Ashram was a life-changing experience. The peace and spiritual energy there is indescribable. Swami Ji's presence radiates divine grace.",
  },
  {
    id: 3,
    name: 'Acharya Vinod Tiwari',
    location: 'Prayagraj',
    quote:
      "As a fellow scholar of Vedanta, I am constantly inspired by Swami Ji's depth of knowledge and his tireless commitment to preserving and spreading Sanatan Dharma across the world.",
  },
  {
    id: 4,
    name: 'Sunita Devi',
    location: 'Ambala',
    quote:
      "Through Swami Ji's guidance, our entire community has been uplifted. The Shivganga project brought water, education, and hope to our village. He is truly a saint of the people.",
  },
  {
    id: 5,
    name: 'Michael Thompson',
    location: 'New York, USA',
    quote:
      "I traveled from New York to attend Swami Ji's International Yoga Day celebration at Times Square. His message of universal consciousness transcends all cultural and religious boundaries.",
  },
];

export function Testimonials() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const goToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % testimonials.length);
  }, []);

  const goToIndex = (index: number) => {
    setActiveIndex(index);
  };

  // Auto-rotate every 6 seconds
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(goToNext, 6000);
    return () => clearInterval(interval);
  }, [isPaused, goToNext]);

  return (
    <section id="testimonials" className="section-padding grain relative overflow-hidden">
      <div className="container-custom relative z-10">
        <SectionHeading
          eyebrow="Voices of devotion"
          title="Hearts Touched by Grace"
          subtitle="Devotees and seekers, in their own words"
        />

        {/* Single large editorial quote */}
        <div
          className="mx-auto max-w-3xl"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="relative min-h-[300px] text-center md:min-h-[260px]">
            <AnimatePresence mode="wait">
              <motion.figure
                key={activeIndex}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              >
                <span
                  aria-hidden
                  className="block font-display text-7xl leading-[0.5] text-[var(--brand-gold)]/40"
                >
                  “
                </span>
                <blockquote className="mt-5">
                  <p className="font-spiritual fluid-text-lg italic leading-[1.65] text-[var(--text-strong)] text-balance">
                    {testimonials[activeIndex].quote}
                  </p>
                </blockquote>
                <figcaption className="mt-8">
                  <p className="font-display text-base text-[var(--brand-maroon)]">
                    {testimonials[activeIndex].name}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--text-soft)]">
                    {testimonials[activeIndex].location}
                  </p>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          {/* Dots */}
          <div className="mt-10 flex justify-center gap-2.5">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => goToIndex(index)}
                aria-label={`Go to testimonial ${index + 1}`}
                className="group flex h-6 items-center"
              >
                <span
                  className={`block h-px transition-all duration-500 ${
                    activeIndex === index
                      ? 'w-9 bg-[var(--brand-gold)]'
                      : 'w-4 bg-[var(--line-strong)] group-hover:bg-[var(--brand-gold)]/50'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
