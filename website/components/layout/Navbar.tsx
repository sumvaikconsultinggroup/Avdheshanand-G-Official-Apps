'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronDown, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export function Navbar() {
  const { t } = useTranslation('nav');
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const navLinks: Array<{
    name: string;
    href: string;
    children?: Array<{ name: string; href: string }>;
  }> = [
    { name: t('home'), href: '/' },
    { name: t('about'), href: '/about' },
    {
      name: t('wisdomLibrary'),
      href: '#',
      children: [
        { name: t('books'), href: '/books' },
        { name: t('podcasts'), href: '/podcasts' },
        { name: t('articles'), href: '/articles' },
        { name: t('videos'), href: '/videos' },
        { name: t('media', 'Press & Talks'), href: '/media' },
      ],
    },
    { name: t('schedule'), href: '/schedule' },
    { name: t('ashramStay', 'Ashram stay'), href: '/rooms' },
    { name: t('mantraDiksha', 'Mantra Diksha'), href: '/mantra-diksha' },
    { name: t('panchang'), href: '/panchang' },
    { name: t('live'), href: '/live' },
    { name: t('gallery'), href: '/gallery' },
    { name: t('volunteer'), href: '/volunteer' },
  ];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : href !== '#' && pathname?.startsWith(href);

  return (
    <>
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-[background-color,box-shadow,border-color] duration-500',
          isScrolled
            ? 'border-[var(--line-soft)] bg-[rgba(248,244,234,0.92)] shadow-[0_1px_0_rgba(107,79,51,0.06)]'
            : 'border-[var(--line-soft)]/60 bg-[rgba(248,244,234,0.82)]'
        )}
      >
        <div className="container-wide flex h-[76px] items-center justify-between gap-6">
          {/* Brand */}
          <Link href="/" className="group flex min-w-0 items-center gap-3.5">
            <Image
              src="/assets/Avdheshanandg mission logo.png"
              alt="Swami Avdheshanand G"
              width={44}
              height={44}
              className="h-11 w-11 shrink-0 rounded-full object-contain ring-1 ring-[var(--line-soft)] transition-shadow duration-300 group-hover:ring-[var(--line-gold)]"
              priority
            />
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate font-display text-[1.05rem] leading-tight tracking-tight text-[var(--text-strong)]">
                Swami Avdheshanand G
              </span>
              <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold)]">
                Acharya Mahamandaleshwar
              </span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-0.5 xl:gap-1 lg:flex">
            {navLinks.map((link) => (
              <div
                key={link.name}
                className="relative"
                onMouseEnter={() => link.children && setActiveDropdown(link.name)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                {link.children ? (
                  <button
                    type="button"
                    onClick={() => setActiveDropdown(activeDropdown === link.name ? null : link.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-[12.5px] font-medium tracking-[0.04em] text-[var(--text-strong)] transition-colors hover:text-[var(--brand-saffron)]"
                  >
                    {link.name}
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 text-[var(--brand-gold)] transition-transform duration-300',
                        activeDropdown === link.name && 'rotate-180'
                      )}
                    />
                  </button>
                ) : (
                  <Link
                    href={link.href}
                    data-active={isActive(link.href)}
                    className="link-underline mx-3 inline-flex py-2 text-[12.5px] font-medium tracking-[0.04em] text-[var(--text-strong)] transition-colors hover:text-[var(--brand-saffron)]"
                  >
                    {link.name}
                  </Link>
                )}

                <AnimatePresence>
                  {link.children && activeDropdown === link.name && (
                    <motion.div
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute left-1/2 top-full w-60 -translate-x-1/2 pt-4"
                    >
                      <div className="overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-[var(--bg-raised)] p-2 shadow-[var(--shadow-lift)]">
                        <p className="px-4 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-gold)]">
                          {t('wisdomLibrary')}
                        </p>
                        {link.children.map((child) => (
                          <Link
                            key={child.name}
                            href={child.href}
                            className="group/item flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-[var(--text-body)] transition-colors hover:bg-[var(--bg-sunken)] hover:text-[var(--text-strong)]"
                          >
                            <span>{child.name}</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--brand-gold)] opacity-0 transition-opacity group-hover/item:opacity-100" />
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher isScrolled={isScrolled} />
            <Link
              href="/donate"
              className="btn-primary hidden px-6 py-2.5 text-[13px] sm:inline-flex"
            >
              {t('donate')}
            </Link>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((value) => !value)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line-strong)] text-[var(--text-strong)] transition-colors hover:border-[var(--brand-gold)] lg:hidden"
              aria-label="Toggle navigation"
            >
              {isMobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile menu — full-screen night overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-night-section fixed inset-0 z-40 overflow-y-auto lg:hidden"
          >
            <div className="container-custom flex min-h-full flex-col justify-between pb-10 pt-28">
              <nav className="space-y-1">
                {navLinks.map((link, index) => (
                  <motion.div
                    key={link.name}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * index, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {link.children ? (
                      <div className="border-b border-white/[0.07] py-4">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold-bright)]">
                          {link.name}
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {link.children.map((child) => (
                            <Link
                              key={child.name}
                              href={child.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className="font-display text-xl text-[var(--text-inverse)] transition-colors hover:text-[var(--brand-gold-bright)]"
                            >
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <Link
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-between border-b border-white/[0.07] py-4 font-display text-2xl text-[var(--text-inverse)] transition-colors hover:text-[var(--brand-gold-bright)]"
                      >
                        {link.name}
                        <ArrowUpRight className="h-5 w-5 text-[var(--brand-gold)]" />
                      </Link>
                    )}
                  </motion.div>
                ))}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="mt-10"
              >
                <Link
                  href="/donate"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="btn-gold w-full justify-center"
                >
                  {t('donate')}
                </Link>
                <p className="mt-6 text-center font-sanskrit text-sm text-white/40">
                  ॐ सर्वे भवन्तु सुखिनः
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
