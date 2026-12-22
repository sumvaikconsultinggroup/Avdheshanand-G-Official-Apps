import type { ImageSource } from 'expo-image';
import { localized, sized } from '../home/useHomeData';

type Localized = Record<string, string | undefined>;

export interface Campaign {
  _id: string;
  title: string;
  titleTranslations?: Localized;
  description?: string;
  descriptionTranslations?: Localized;
  additionalText?: string;
  additionalTextTranslations?: Localized;
  goal: number;
  achieved: number;
  donors?: number;
  totalDays?: number;
  createdAt?: string;
  backgroundImage?: string;
}

export interface Cause {
  id: string;
  title: string;
  text: string[];
  photo: (width: number) => ImageSource | number;
  goal: number;
  achieved: number;
  donors: number;
  daysLeft: number;
}

export type Mode = 'one_time' | 'subscription';

export interface DonorForm {
  fullName: string;
  email: string;
  mobile: string;
  nationality: 'Indian' | 'Foreign national';
  address: string;
  panNumber: string;
  taxBenefitOptIn: boolean;
  isAnonymous: boolean;
  dedicationType: 'general' | 'memory' | 'honor' | 'occasion';
  dedicatedTo: string;
  dedicationMessage: string;
}

export const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;

const DEVANAGARI = /[\u0900-\u097F]/;

// Stand-ins until a cause has a photo of its own in the dashboard.
const PICTURES: [RegExp, number][] = [
  [/gau|cow|गौ|गाय/i, require('../../../assets/images/donate/gau.webp')],
  [/prasad|anna|food|प्रसाद|अन्न|भोजन/i, require('../../../assets/images/donate/prasad.webp')],
  [/hospital|health|medical|अस्पताल|स्वास्थ्य/i, require('../../../assets/images/donate/health.webp')],
  [/education|school|vidya|शिक्षा|विद्या/i, require('../../../assets/images/donate/education.webp')],
];
const OFFERING: number = require('../../../assets/images/home/pathway-write.webp');

/** "Gau Seva (गौ सेवा)" carries both names; show the reader's. */
function nameFor(title: string, hindi: boolean) {
  const both = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(title);
  if (!both || DEVANAGARI.test(both[1]) === DEVANAGARI.test(both[2])) return title;
  return DEVANAGARI.test(both[1]) === hindi ? both[1] : both[2];
}

export function toCauses(campaigns: Campaign[], lang: string): Cause[] {
  const hindi = lang === 'hi' || lang === 'mr';
  const used = new Set<string>();
  return campaigns.map((campaign) => {
    // Several causes were saved with the same photo; only the first keeps it.
    const uri = campaign.backgroundImage ?? '';
    const own = uri.startsWith('http') && !used.has(uri);
    if (own) used.add(uri);
    const picture = PICTURES.find(([words]) => words.test(campaign.title))?.[1] ?? OFFERING;

    // Some causes hold the English in one field and the Hindi in the other.
    const all = [
      localized(campaign.descriptionTranslations, campaign.description, lang),
      localized(campaign.additionalTextTranslations, campaign.additionalText, lang),
    ].filter(Boolean);
    const readable = all.filter((text) => DEVANAGARI.test(text) === hindi);

    const ends = campaign.createdAt && campaign.totalDays ? new Date(campaign.createdAt).getTime() + campaign.totalDays * 86400000 : 0;
    return {
      id: campaign._id,
      title: nameFor(localized(campaign.titleTranslations, campaign.title, lang), hindi),
      text: readable.length > 0 ? readable : all,
      photo: (width) => (own ? { uri: sized(uri, width) } : picture),
      goal: campaign.goal || 0,
      achieved: campaign.achieved || 0,
      donors: campaign.donors || 0,
      daysLeft: Math.max(0, Math.ceil((ends - Date.now()) / 86400000)),
    };
  });
}
