'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const socialLinks = [
  { name: 'YouTube', icon: Youtube, href: 'https://www.youtube.com/@avdheshanandg' },
  { name: 'Facebook', icon: Facebook, href: 'https://www.facebook.com/AvdheshanandG/' },
  { name: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/avdheshanandg_official/' },
  { name: 'Twitter', icon: Twitter, href: 'https://twitter.com/AvdheshanandG' },
];

const quickLinks = [
  { key: 'home', href: '/' },
  { key: 'about', href: '/about' },
  { key: 'schedule', href: '/schedule' },
  { key: 'books', href: '/books' },
  { key: 'videos', href: '/videos' },
  { key: 'volunteer', href: '/volunteer' },
  { key: 'ashramStay', href: '/rooms' },
  { key: 'mantraDiksha', href: '/mantra-diksha' },
];

const libraryLinks = [
  { key: 'articles', href: '/articles' },
  { key: 'podcasts', href: '/podcasts' },
  { key: 'media', href: '/media' },
  { key: 'gallery', href: '/gallery' },
  { key: 'panchang', href: '/panchang' },
  { key: 'live', href: '/live' },
  { key: 'donate', href: '/donate' },
];

export function Footer() {
  const { t } = useTranslation('footer');
  const { t: tCommon } = useTranslation('common');
  const { t: tNav } = useTranslation('nav');

  return (
    <footer className="bg-night-section grain relative overflow-hidden">
      {/* Blessing band */}
      <div className="container-custom relative">
        <div className="flex flex-col items-center gap-6 border-b border-white/[0.08] py-16 text-center md:py-20">
          <span className="font-sanskrit text-2xl text-[var(--brand-gold-bright)]/80">ॐ</span>
          <p className="max-w-3xl font-display text-2xl leading-snug text-[var(--text-inverse)] md:text-4xl">
            {tCommon('sarveBlessing')}
          </p>
          <p className="max-w-xl text-sm leading-relaxed text-white/50">{t('newsletterText')}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
            <Link href="/donate" className="btn-gold">
              {t('subscribeWithLove')}
            </Link>
            <Link href="/volunteer" className="btn-outline-light">
              {tNav('volunteer')}
            </Link>
          </div>
        </div>

        {/* Link columns */}
        <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr,0.8fr,0.8fr,1.1fr]">
          <div>
            <div className="flex items-center gap-4">
              <Image
                src="/assets/Avdheshanandg mission logo.png"
                alt="Swami Avdheshanand G"
                width={52}
                height={52}
                className="h-13 w-13 rounded-full object-contain ring-1 ring-white/15"
              />
              <div>
                <p className="font-display text-xl tracking-tight text-[var(--text-inverse)]">
                  Swami Avdheshanand G
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold-bright)]">
                  Acharya Mahamandaleshwar · Juna Akhara
                </p>
              </div>
            </div>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/50">{t('tagline')}</p>
            <div className="mt-7 flex gap-2.5">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-white/60 transition-colors duration-300 hover:border-[var(--brand-gold-bright)]/60 hover:text-[var(--brand-gold-bright)]"
                  aria-label={social.name}
                >
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <nav aria-label={t('quickLinks')}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold-bright)]">
              {t('quickLinks')}
            </h3>
            <ul className="mt-6 space-y-3.5">
              {quickLinks.map((link) => (
                <li key={link.key}>
                  <Link
                    href={link.href}
                    className="link-underline text-sm text-white/60 transition-colors hover:text-[var(--text-inverse)]"
                  >
                    {tNav(link.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={tNav('wisdomLibrary')}>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold-bright)]">
              {tNav('wisdomLibrary')}
            </h3>
            <ul className="mt-6 space-y-3.5">
              {libraryLinks.map((link) => (
                <li key={link.key}>
                  <Link
                    href={link.href}
                    className="link-underline text-sm text-white/60 transition-colors hover:text-[var(--text-inverse)]"
                  >
                    {tNav(link.key)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--brand-gold-bright)]">
              {t('contactUs')}
            </h3>
            <div className="mt-6 space-y-5 text-sm text-white/60">
              <div className="flex items-start gap-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold-bright)]" />
                <span className="leading-relaxed" style={{ whiteSpace: 'pre-line' }}>
                  {t('address')}
                </span>
              </div>
              <a
                href={`tel:${t('phone')}`}
                className="flex items-center gap-3.5 transition-colors hover:text-[var(--text-inverse)]"
              >
                <Phone className="h-4 w-4 shrink-0 text-[var(--brand-gold-bright)]" />
                <span>{t('phone')}</span>
              </a>
              <a
                href={`mailto:${t('email')}`}
                className="flex items-center gap-3.5 transition-colors hover:text-[var(--text-inverse)]"
              >
                <Mail className="h-4 w-4 shrink-0 text-[var(--brand-gold-bright)]" />
                <span>{t('email')}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Legal bar */}
        <div className="flex flex-col gap-4 border-t border-white/[0.08] py-7 text-[13px] text-white/40 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {tCommon('copyright')} {tCommon('forSpiritualSeekers')}
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="transition-colors hover:text-white/75">
              {tCommon('privacyPolicy')}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white/75">
              {tCommon('termsOfService')}
            </Link>
            <a
              href="#top"
              onClick={(event) => {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 text-[var(--brand-gold-bright)]/80 transition-colors hover:text-[var(--brand-gold-bright)]"
            >
              <ArrowUpRight className="h-3.5 w-3.5 -rotate-45" />
              Top
            </a>
          </div>
        </div>
      </div>

      {/* Watermark */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 select-none font-display text-[22vw] leading-none text-white/[0.025]"
      >
        अवधेशानन्द
      </div>
    </footer>
  );
}
