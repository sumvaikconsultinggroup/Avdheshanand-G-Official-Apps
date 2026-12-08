'use client';

import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Languages } from 'lucide-react';

interface LanguageSwitcherProps {
  isScrolled?: boolean;
}

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
  { code: 'as', label: 'অসমীয়া' },
];

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function LanguageSwitcher(_props: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation('common');
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const currentLanguage = i18n.language?.split('-')[0] || 'en';
  const current = useMemo(
    () => LANGUAGES.find((language) => language.code === currentLanguage) || LANGUAGES[0],
    [currentLanguage]
  );

  if (!mounted) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('changeLanguage')}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-transparent px-3.5 py-2 text-[13px] font-medium text-[var(--text-strong)] transition-colors duration-300 hover:border-[var(--brand-gold)]"
      >
        <Languages className="h-4 w-4 text-[var(--brand-gold)]" />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="sm:hidden">{current.code.toUpperCase()}</span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform duration-300', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-3 w-64 rounded-2xl border border-[var(--line-soft)] bg-[var(--bg-raised)] p-2 shadow-[var(--shadow-lift)]"
        >
          <div className="px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-gold)]">
              {t('language')}
            </p>
            <p className="mt-1 text-xs text-[var(--text-soft)]">{t('changeLanguage')}</p>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {LANGUAGES.map((language) => {
              const active = language.code === currentLanguage;
              return (
                <button
                  key={language.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    i18n.changeLanguage(language.code);
                    document.documentElement.lang = language.code;
                    setOpen(false);
                  }}
                  className={cn(
                    'rounded-xl px-3.5 py-2 text-left text-sm transition-colors duration-200',
                    active
                      ? 'bg-[var(--bg-sunken)] font-medium text-[var(--brand-maroon)]'
                      : 'text-[var(--text-body)] hover:bg-[var(--bg-sunken)]/60 hover:text-[var(--text-strong)]'
                  )}
                >
                  {language.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
