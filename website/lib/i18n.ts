import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import HttpBackend from 'i18next-http-backend';

// English + Hindi are bundled synchronously so the first paint never flashes
// raw keys (e.g. "hero.title"). The other 10 languages load over HTTP.
import enCommon from '@/public/locales/en/common.json';
import enNav from '@/public/locales/en/nav.json';
import enFooter from '@/public/locales/en/footer.json';
import enHome from '@/public/locales/en/home.json';
import enAbout from '@/public/locales/en/about.json';
import enSchedule from '@/public/locales/en/schedule.json';
import enDonate from '@/public/locales/en/donate.json';
import enVolunteer from '@/public/locales/en/volunteer.json';
import enArticles from '@/public/locales/en/articles.json';
import enBooks from '@/public/locales/en/books.json';
import enVideos from '@/public/locales/en/videos.json';
import enPodcasts from '@/public/locales/en/podcasts.json';
import enGallery from '@/public/locales/en/gallery.json';
import enAuth from '@/public/locales/en/auth.json';
import enPanchang from '@/public/locales/en/panchang.json';

import hiCommon from '@/public/locales/hi/common.json';
import hiNav from '@/public/locales/hi/nav.json';
import hiFooter from '@/public/locales/hi/footer.json';
import hiHome from '@/public/locales/hi/home.json';
import hiAbout from '@/public/locales/hi/about.json';
import hiSchedule from '@/public/locales/hi/schedule.json';
import hiDonate from '@/public/locales/hi/donate.json';
import hiVolunteer from '@/public/locales/hi/volunteer.json';
import hiArticles from '@/public/locales/hi/articles.json';
import hiBooks from '@/public/locales/hi/books.json';
import hiVideos from '@/public/locales/hi/videos.json';
import hiPodcasts from '@/public/locales/hi/podcasts.json';
import hiGallery from '@/public/locales/hi/gallery.json';
import hiAuth from '@/public/locales/hi/auth.json';
import hiPanchang from '@/public/locales/hi/panchang.json';

const NAMESPACES = [
  'common',
  'nav',
  'footer',
  'home',
  'about',
  'schedule',
  'donate',
  'volunteer',
  'articles',
  'books',
  'videos',
  'podcasts',
  'gallery',
  'auth',
  'panchang',
];

const bundledResources = {
  en: {
    common: enCommon,
    nav: enNav,
    footer: enFooter,
    home: enHome,
    about: enAbout,
    schedule: enSchedule,
    donate: enDonate,
    volunteer: enVolunteer,
    articles: enArticles,
    books: enBooks,
    videos: enVideos,
    podcasts: enPodcasts,
    gallery: enGallery,
    auth: enAuth,
    panchang: enPanchang,
  },
  hi: {
    common: hiCommon,
    nav: hiNav,
    footer: hiFooter,
    home: hiHome,
    about: hiAbout,
    schedule: hiSchedule,
    donate: hiDonate,
    volunteer: hiVolunteer,
    articles: hiArticles,
    books: hiBooks,
    videos: hiVideos,
    podcasts: hiPodcasts,
    gallery: hiGallery,
    auth: hiAuth,
    panchang: hiPanchang,
  },
};

i18n
  .use(HttpBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: (code) => {
      if (!code) return ['en'];
      if (code.startsWith('en')) return ['en'];
      if (code.startsWith('hi')) return ['hi', 'en'];
      return ['hi', 'en'];
    },
    supportedLngs: ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or', 'as'],
    nonExplicitSupportedLngs: true,
    defaultNS: 'common',
    ns: NAMESPACES,
    resources: bundledResources,
    // en/hi are bundled above; everything else is fetched from /locales at runtime
    partialBundledLanguages: true,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
    backend: {
      loadPath: '/locales/{{lng}}/{{ns}}.json',
    },
    react: {
      useSuspense: false,
    },
  });

export default i18n;
