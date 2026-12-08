'use client';

import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { SectionHeading } from '../ui/SectionHeading';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import api from '@/lib/api';

interface ShelfBook {
  id: string | number;
  title: string;
  subtitle: string;
  category: string;
  coverImage?: string;
  purchaseUrl?: string;
}

const fallbackBooks: ShelfBook[] = [
  {
    id: 1,
    title: 'Eternal Wisdom',
    subtitle: 'From the Discourses of H.H. Swami Avdheshanand Giri',
    category: 'Discourses',
  },
  {
    id: 2,
    title: 'The Path to Ananda',
    subtitle: "A Mystic's Guide to Unlimited Happiness",
    category: 'Spiritual Guide',
  },
  {
    id: 3,
    title: 'Journey To Self',
    subtitle: 'Discovering the Divine Within',
    category: 'Philosophy',
  },
  {
    id: 4,
    title: '108 Nuggets of Wisdom',
    subtitle: 'For Life',
    category: 'Wisdom',
  },
  {
    id: 5,
    title: 'Unfolding Divinity Within',
    subtitle: 'Awakening the Sacred Self',
    category: 'Meditation',
  },
  {
    id: 6,
    title: 'Eternal Echoes',
    subtitle: 'Reverberations of Truth',
    category: 'Vedanta',
  },
  {
    id: 7,
    title: 'Gharisth Gita',
    subtitle: 'Wisdom for the Householder',
    category: 'Scripture',
  },
  {
    id: 8,
    title: 'Brahm Hi Satya Hai',
    subtitle: 'The Supreme Truth',
    category: 'Vedanta',
  },
];

// Two alternating cover treatments keep the shelf lively but restrained
const coverTones = [
  'bg-[linear-gradient(165deg,#3a2024_0%,#58151f_55%,#2a1014_100%)]',
  'bg-[linear-gradient(165deg,#2b1a10_0%,#4a3116_60%,#241408_100%)]',
];

export function FeaturedBooks() {
  const carouselRef = useRef<HTMLDivElement>(null);
  const [books, setBooks] = useState<ShelfBook[]>(fallbackBooks);

  useEffect(() => {
    api
      .get('/allbooks')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        if (!Array.isArray(data) || data.length === 0) return;
        const mapped: ShelfBook[] = data.map(
          (book: {
            _id?: string;
            title?: string;
            author?: string;
            description?: string;
            genre?: string;
            coverImage?: string;
            purchaseUrl?: string;
          }, index: number) => ({
            id: book._id || index,
            title: book.title || 'Untitled',
            subtitle: book.author || book.description?.slice(0, 80) || '',
            category: book.genre || 'Book',
            coverImage: book.coverImage,
            purchaseUrl: book.purchaseUrl,
          })
        );
        setBooks(mapped.slice(0, 12));
      })
      .catch(() => {
        // keep fallback
      });
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 280;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      id="books-showcase"
      className="section-padding relative overflow-hidden border-y border-[var(--line-soft)] bg-[var(--bg-sunken)]/50"
    >
      <div className="container-wide relative">
        {/* Header row */}
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 md:mb-16">
          <SectionHeading
            eyebrow="Sacred literature"
            title="Words That Awaken"
            subtitle="Explore the profound wisdom penned by Swami Ji"
            align="left"
            className="mb-0 max-w-xl"
          />
          <div className="flex items-center gap-3 pb-1">
            <button
              onClick={() => scroll('left')}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--text-strong)] transition-colors duration-300 hover:border-[var(--brand-gold)] hover:text-[var(--brand-gold)]"
              aria-label="Scroll left"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--text-strong)] transition-colors duration-300 hover:border-[var(--brand-gold)] hover:text-[var(--brand-gold)]"
              aria-label="Scroll right"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Shelf */}
        <div
          ref={carouselRef}
          className="-mx-5 flex snap-x snap-mandatory gap-7 overflow-x-auto px-5 pb-10 pt-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-8 sm:px-8"
        >
          {books.map((book, index) => (
            <motion.div
              key={book.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: (index % 4) * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="group w-[210px] shrink-0 snap-start sm:w-[230px]"
            >
              {/* Cover */}
              <a
                href={book.purchaseUrl || '/books'}
                target={book.purchaseUrl ? '_blank' : undefined}
                rel={book.purchaseUrl ? 'noopener noreferrer' : undefined}
                className={`relative block aspect-[2/3] overflow-hidden rounded-r-xl rounded-l-[4px] ${coverTones[index % 2]} shadow-[0_18px_36px_-18px_rgba(41,17,10,0.5)] transition-all duration-500 ease-out group-hover:-translate-y-3 group-hover:shadow-[0_34px_50px_-20px_rgba(41,17,10,0.55)]`}
              >
                {book.coverImage ? (
                  <>
                    <Image
                      src={book.coverImage}
                      alt={book.title}
                      fill
                      sizes="230px"
                      className="object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1d0e11]/85 to-transparent p-4 pt-10">
                      <h3 className="line-clamp-2 font-display text-[15px] leading-tight text-[#f4ead8]">
                        {book.title}
                      </h3>
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-[#c99b3f]">
                        {book.category}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-between p-7 text-center">
                    <span className="font-sanskrit text-base text-[#c99b3f]/60">ॐ</span>
                    <div>
                      <h3 className="font-display text-[1.35rem] leading-tight text-[#ecd9ae]">
                        {book.title}
                      </h3>
                      <p className="mt-3 line-clamp-3 font-spiritual text-[13px] italic leading-relaxed text-[#ecd9ae]/60">
                        {book.subtitle}
                      </p>
                    </div>
                    <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#c99b3f]/80">
                      {book.category}
                    </span>
                  </div>
                )}

                {/* Spine highlight */}
                <div className="absolute inset-y-0 left-0 w-[7px] bg-gradient-to-r from-black/40 to-transparent" />
                <div className="absolute inset-y-0 left-[7px] w-px bg-white/10" />

                {/* Gold frame */}
                {!book.coverImage && (
                  <div className="absolute inset-3 rounded-sm border border-[#c99b3f]/30 transition-colors duration-500 group-hover:border-[#c99b3f]/60" />
                )}

                {/* Sheen on hover */}
                <div className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/[0.07] to-transparent transition-transform duration-1000 ease-out group-hover:translate-x-full" />
              </a>

              {/* Shelf shadow */}
              <div className="mx-auto mt-3 h-1.5 w-3/4 rounded-full bg-[#3a1a0c]/10 blur-[3px] transition-all duration-500 group-hover:w-1/2 group-hover:bg-[#3a1a0c]/5" />
            </motion.div>
          ))}
        </div>

        {/* Footer row: quote + CTA */}
        <div className="mt-10 flex flex-col items-center gap-8 border-t border-[var(--line-soft)] pt-12 text-center">
          <blockquote className="max-w-2xl font-spiritual fluid-text-lg italic leading-relaxed text-[var(--text-strong)]">
            &ldquo;The true purpose of reading sacred texts is not to gather information,
            but to transform the reader.&rdquo;
          </blockquote>
          <Link href="/books" className="btn-secondary">
            Browse the library
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
