'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, BookOpen, Loader2, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';

const fallbackBooks = [
  {
    title: 'Eternal Wisdom',
    description: 'From the Discourses, Lectures and Writings of H.H. Swami Avdheshanand Giri',
    cover: '/assets/videoseries/Book1.jpg',
    price: '₹450',
    rating: 4.9,
    category: 'Discourses',
  },
  {
    title: 'The Path to Ananda',
    description: "A Mystic's Guide to Unlimited Happiness",
    cover: '/assets/videoseries/Book2.jpg',
    price: '₹399',
    rating: 4.8,
    category: 'Spiritual Guide',
  },
  {
    title: 'Journey To Self',
    description: 'Discovering the Divine Within',
    cover: '/assets/videoseries/Book3.jpg',
    price: '₹350',
    rating: 4.7,
    category: 'Philosophy',
  },
  {
    title: '108 Nuggets of Wisdom',
    description: 'For Life',
    cover: '/assets/videoseries/Book4.jpg',
    price: '₹299',
    rating: 4.9,
    category: 'Wisdom',
  },
];

interface Book {
  _id?: string;
  title: string;
  author?: string;
  description?: string;
  cover?: string;
  image?: string;
  coverImage?: string;
  price?: string | number;
  rating?: number;
  category?: string;
  genre?: string;
  language?: string;
  pages?: number;
  purchaseUrl?: string;
}

export default function BooksPage() {
  const { t } = useTranslation('books');
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All Books');
  const [visibleCount, setVisibleCount] = useState(8);

  useEffect(() => {
    api
      .get('/allbooks')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        setBooks(data.length > 0 ? data : fallbackBooks);
      })
      .catch(() => {
        setBooks(fallbackBooks);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const dynamicCategories = Array.from(
      new Set(
        books
          .map((book) => book.category)
          .filter((value): value is string => Boolean(value))
      )
    );
    return ['All Books', ...dynamicCategories];
  }, [books]);

  const filteredBooks = useMemo(() => {
    if (selectedCategory === 'All Books') return books;
    return books.filter((book) => book.category === selectedCategory);
  }, [books, selectedCategory]);

  const visibleBooks = filteredBooks.slice(0, visibleCount);
  const canLoadMore = visibleCount < filteredBooks.length;

  const formatPrice = (price?: string | number) => {
    if (!price) return '₹0';
    if (typeof price === 'string') return price.startsWith('₹') ? price : `₹${price}`;
    return `₹${price}`;
  };

  return (
    <div>
      <PageHero
        tone="dark"
        eyebrow={t('hero.sanskritTitle')}
        title={t('hero.title')}
        highlight={t('hero.titleHighlight')}
        subtitle={t('hero.subtitle')}
      />

      <section className="section-padding grain relative">
        <div className="container-wide">
          {/* Category filter */}
          <div className="mb-16 flex flex-wrap items-baseline justify-center gap-x-8 gap-y-3 border-b border-[var(--line-soft)] pb-5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setVisibleCount(8);
                }}
                data-active={selectedCategory === category}
                className={`link-underline pb-1 text-[13px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 ${
                  selectedCategory === category
                    ? 'text-[var(--brand-maroon)]'
                    : 'text-[var(--text-soft)] hover:text-[var(--text-strong)]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
              <p className="text-sm text-[var(--text-soft)]">Loading books...</p>
            </div>
          )}

          {!loading && filteredBooks.length === 0 && (
            <div className="py-24 text-center">
              <BookOpen className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
              <h3 className="font-display text-2xl text-[var(--text-strong)]">{t('noBooks')}</h3>
            </div>
          )}

          {!loading && filteredBooks.length > 0 && (
            <div className="grid grid-cols-2 gap-x-7 gap-y-16 md:grid-cols-3 xl:grid-cols-4">
              {visibleBooks.map((book, index) => (
                <motion.article
                  key={book._id || book.title}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ delay: (index % 4) * 0.07, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  className="group flex flex-col"
                >
                  {/* Cover */}
                  <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[var(--bg-sunken)] shadow-[0_20px_38px_-20px_rgba(41,17,10,0.4)] transition-all duration-500 ease-out group-hover:-translate-y-2.5 group-hover:shadow-[0_36px_52px_-22px_rgba(41,17,10,0.48)]">
                    <Image
                      src={book.cover || book.image || book.coverImage || '/assets/videoseries/Book1.jpg'}
                      alt={book.title}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      className="object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]" />
                    {/* Spine shadow */}
                    <div className="absolute inset-y-0 left-0 w-[6px] bg-gradient-to-r from-black/25 to-transparent" />
                  </div>

                  {/* Meta */}
                  <div className="mt-6 flex flex-1 flex-col">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--brand-gold)]">
                        {book.category || book.genre || 'Book'}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-soft)]">
                        <Star className="h-3 w-3 fill-current text-[var(--brand-gold)]" />
                        {book.rating || 5.0}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)] md:text-xl">
                      {book.title}
                    </h3>
                    {book.author && (
                      <p className="mt-1 text-xs font-medium italic text-[var(--text-soft)]">
                        {book.author}
                      </p>
                    )}
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[var(--text-body)]">
                      {book.description || ''}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--line-soft)] pt-4">
                      <span className="font-display text-lg text-[var(--brand-maroon)]">
                        {formatPrice(book.price)}
                      </span>
                      {book.purchaseUrl ? (
                        <a
                          href={book.purchaseUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="link-underline inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-strong)]"
                        >
                          {t('buyNow')}
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                        </a>
                      ) : (
                        <span className="text-xs text-[var(--text-faint)]">{t('linkUnavailable')}</span>
                      )}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}

          {!loading && filteredBooks.length > 0 && canLoadMore && (
            <div className="mt-16 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((current) => current + 8)}
                className="btn-secondary"
              >
                Load more books
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Closing quote + disclaimer */}
      <section className="border-t border-[var(--line-soft)] bg-[var(--bg-raised)] py-20 md:py-24">
        <div className="container-custom max-w-3xl text-center">
          <span aria-hidden className="font-sanskrit text-2xl text-[var(--brand-gold)]/60">ॐ</span>
          <p className="mt-6 font-spiritual fluid-text-xl italic leading-relaxed text-[var(--text-strong)] text-balance">
            &ldquo;The true purpose of reading sacred texts is not to gather information, but to
            transform the reader.&rdquo;
          </p>
          <span className="mx-auto mt-8 block h-px w-14 bg-[var(--line-gold)]" />
          <p className="mt-8 text-xs leading-relaxed text-[var(--text-soft)]">
            {t('externalDisclaimer')}
          </p>
        </div>
      </section>
    </div>
  );
}
