'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, FileText, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';

const fallbackArticles = [
  {
    title: 'The Essence of Advaita: Understanding Non-Duality',
    excerpt:
      'A profound exploration of Advaita philosophy and how it reveals the ultimate unity of all existence.',
    date: 'December 10, 2024',
    readTime: '12 min read',
    category: 'Vedanta',
  },
  {
    title: 'Karma and Its Fruits: A Vedantic Perspective',
    excerpt:
      'Understanding the law of karma, its subtle workings, and the path to liberation from karmic bondage.',
    date: 'December 5, 2024',
    readTime: '10 min read',
    category: 'Philosophy',
  },
  {
    title: 'The Power of Satsang in Spiritual Growth',
    excerpt:
      'Why gathering in the company of truth transforms consciousness and accelerates spiritual evolution.',
    date: 'November 28, 2024',
    readTime: '8 min read',
    category: 'Satsang',
  },
  {
    title: 'Dhyana: The Science of Meditation',
    excerpt: 'A comprehensive guide to the ancient practice of meditation and its transformative power.',
    date: 'November 20, 2024',
    readTime: '15 min read',
    category: 'Practice',
  },
  {
    title: 'The Guru Principle: Dispeller of Darkness',
    excerpt:
      'Understanding the sacred role of the Guru in illuminating the path from ignorance to wisdom.',
    date: 'November 15, 2024',
    readTime: '12 min read',
    category: 'Philosophy',
  },
  {
    title: 'Sanatan Dharma in the Modern World',
    excerpt:
      'How the eternal principles of Sanatan Dharma remain relevant and vital in contemporary times.',
    date: 'November 8, 2024',
    readTime: '9 min read',
    category: 'Vedanta',
  },
];

type LocalizedText = Record<string, string | undefined>;

interface Article {
  _id?: string;
  title: string;
  excerpt?: string;
  description?: string;
  titleTranslations?: LocalizedText;
  descriptionTranslations?: LocalizedText;
  categoryTranslations?: LocalizedText;
  coverImage?: string;
  link?: string;
  date?: string;
  publishedDate?: string;
  createdAt?: string;
  readTime?: string | number;
  category?: string;
}

export default function ArticlesPage() {
  const { t, i18n } = useTranslation('articles');
  const lang = i18n.language?.split('-')[0] || 'en';

  const localized = (translations: LocalizedText | undefined, fallback?: string) =>
    translations?.[lang] || translations?.en || fallback || '';
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(7);

  useEffect(() => {
    api
      .get('/articles')
      .then((response) => {
        const data = response.data?.data || response.data || [];
        setArticles(data.length > 0 ? data : fallbackArticles);
      })
      .catch(() => {
        setArticles(fallbackArticles);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const dynamicCategories = Array.from(
      new Set(
        articles
          .map((article) => article.category)
          .filter((value): value is string => Boolean(value))
      )
    );
    return ['All', ...dynamicCategories];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'All') return articles;
    return articles.filter((article) => article.category === selectedCategory);
  }, [articles, selectedCategory]);

  const [lead, ...rest] = filteredArticles;
  const visibleRest = rest.slice(0, visibleCount - 1);
  const canLoadMore = visibleCount < filteredArticles.length;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const parsed = new Date(dateStr);
      if (Number.isNaN(parsed.getTime())) return dateStr;
      return parsed.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const readLink = (article: Article, className: string, showLabel = true) =>
    article.link ? (
      <a
        href={article.link}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {showLabel && t('readArticle')}
        <ArrowUpRight className="h-4 w-4" />
      </a>
    ) : null;

  return (
    <div>
      <PageHero
        eyebrow={t('hero.sanskritTitle')}
        title={t('hero.title')}
        highlight={t('hero.titleHighlight')}
        subtitle={t('hero.subtitle')}
      />

      <section className="section-padding grain relative">
        <div className="container-custom">
          {/* Category filter — quiet text tabs */}
          <div className="mb-14 flex flex-wrap items-baseline justify-center gap-x-8 gap-y-3 border-b border-[var(--line-soft)] pb-5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setVisibleCount(7);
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
              <p className="text-sm text-[var(--text-soft)]">Loading articles...</p>
            </div>
          )}

          {!loading && filteredArticles.length === 0 && (
            <div className="py-24 text-center">
              <FileText className="mx-auto mb-5 h-12 w-12 text-[var(--brand-gold)]/60" />
              <h3 className="font-display text-2xl text-[var(--text-strong)]">{t('noArticles')}</h3>
            </div>
          )}

          {!loading && lead && (
            <>
              {/* Lead article — magazine opener */}
              <motion.article
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="group mx-auto max-w-3xl pb-16 text-center md:pb-20"
              >
                <p className="eyebrow eyebrow-center">
                  {localized(lead.categoryTranslations, lead.category) || 'Featured'}
                  {formatDate(lead.publishedDate || lead.date || lead.createdAt) &&
                    ` · ${formatDate(lead.publishedDate || lead.date || lead.createdAt)}`}
                </p>
                {lead.coverImage && (
                  <div className="frame-editorial relative mx-auto mt-8 aspect-[16/8] max-w-2xl overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lead.coverImage}
                      alt={localized(lead.titleTranslations, lead.title)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <h2 className="heading-display fluid-text-3xl mt-7 text-balance transition-colors duration-300 group-hover:text-[var(--brand-maroon)]">
                  {localized(lead.titleTranslations, lead.title)}
                </h2>
                <p className="lead-serif mx-auto mt-6 max-w-2xl text-balance">
                  {localized(lead.descriptionTranslations, lead.excerpt || lead.description)}
                </p>
                <div className="mt-8 flex items-center justify-center gap-6 text-xs text-[var(--text-soft)]">
                  {lead.readTime && (
                    <span className="uppercase tracking-[0.2em]">
                      {typeof lead.readTime === 'number' ? `${lead.readTime} min read` : lead.readTime}
                    </span>
                  )}
                  {readLink(
                    lead,
                    'btn-secondary px-6 py-2.5 text-[13px]'
                  )}
                </div>
              </motion.article>

              {/* Journal index */}
              <div className="mx-auto max-w-4xl divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
                {visibleRest.map((article, index) => (
                  <motion.article
                    key={article._id || article.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ delay: (index % 6) * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    className="group relative grid gap-3 py-9 md:grid-cols-[160px,1fr,44px] md:items-baseline md:gap-10"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--brand-gold)]">
                        {localized(article.categoryTranslations, article.category) || 'Article'}
                      </p>
                      <p className="mt-1.5 text-xs text-[var(--text-soft)]">
                        {formatDate(article.publishedDate || article.date || article.createdAt)}
                        {article.readTime &&
                          ` · ${typeof article.readTime === 'number' ? `${article.readTime} min` : article.readTime}`}
                      </p>
                    </div>

                    <div>
                      <h3 className="font-display text-xl leading-snug text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)] md:text-2xl">
                        {article.link ? (
                          <a
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="after:absolute after:inset-0"
                          >
                            {localized(article.titleTranslations, article.title)}
                          </a>
                        ) : (
                          localized(article.titleTranslations, article.title)
                        )}
                      </h3>
                      <p className="mt-2.5 line-clamp-2 max-w-2xl text-[14.5px] leading-relaxed text-[var(--text-body)]">
                        {localized(article.descriptionTranslations, article.excerpt || article.description)}
                      </p>
                    </div>

                    <span
                      className={`hidden h-10 w-10 items-center justify-center self-center rounded-full border transition-all duration-300 md:flex ${
                        article.link
                          ? 'border-[var(--line-strong)] text-[var(--text-soft)] group-hover:border-[var(--brand-gold)] group-hover:text-[var(--brand-gold)]'
                          : 'border-[var(--line-soft)] text-[var(--text-faint)]'
                      }`}
                    >
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </motion.article>
                ))}
              </div>

              {canLoadMore && (
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((current) => current + 6)}
                    className="btn-secondary"
                  >
                    Load more articles
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Newsletter — quiet night band */}
      <section className="bg-night-section grain relative overflow-hidden">
        <div className="container-custom py-20 md:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow eyebrow-center text-[var(--brand-gold-bright)]">Stay close to the teachings</p>
            <h3 className="heading-display mt-6 text-3xl text-[var(--text-inverse)] md:text-4xl">
              Subscribe for Wisdom
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-white/55">
              Receive fresh articles, reflection notes, and spiritual insights directly in your inbox.
            </p>
            <form
              className="mx-auto mt-9 flex max-w-md flex-col gap-3 sm:flex-row"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 rounded-full border border-white/15 bg-white/[0.06] px-6 py-3.5 text-sm text-[var(--text-inverse)] placeholder:text-white/35 outline-none transition-colors duration-300 focus:border-[var(--brand-gold-bright)]/60"
              />
              <button type="submit" className="btn-gold whitespace-nowrap">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
