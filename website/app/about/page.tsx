'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Crown,
  Flame,
  GraduationCap,
  MapPin,
  Mountain,
  Plus,
  Star,
} from 'lucide-react';
import { LucideIcon } from 'lucide-react';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';

interface HighlightCard {
  title: string;
  description: string;
  icon: LucideIcon;
}

const biographyTimeline: HighlightCard[] = [
  {
    title: 'Early Spiritual Inclination',
    description:
      'Born on November 24, 1962 in Khurja, Uttar Pradesh, Swami Ji displayed unusual spiritual depth and inwardness from a very young age.',
    icon: Calendar,
  },
  {
    title: 'Journey to the Himalayas',
    description:
      'At the age of 18, he left worldly comforts in search of truth, undertaking intense study, tapasya, and sadhana in the Himalayas.',
    icon: Mountain,
  },
  {
    title: 'Sannyas and Lineage',
    description:
      'He received Sannyas Diksha into the Juna Akhara tradition and emerged as one of the most respected spiritual leaders of his generation.',
    icon: Flame,
  },
  {
    title: 'Global Spiritual Leadership',
    description:
      'As Acharya Mahamandaleshwar of Juna Akhara and President of the Hindu Dharma Acharya Sabha, he continues to guide millions with compassion and clarity.',
    icon: Crown,
  },
];

const recognitions: HighlightCard[] = [
  {
    title: 'Hindu Renaissance Award (2008)',
    description:
      "Recognized as 'Hindu of the Year' by Hinduism Today for advancing Sanatan Dharma globally.",
    icon: Award,
  },
  {
    title: 'Doctor of Literature (D.Litt)',
    description:
      'Honored for extraordinary contribution to spiritual literature, wisdom traditions, and humanitarian thought.',
    icon: GraduationCap,
  },
  {
    title: 'Champions of Change (2019)',
    description:
      'Awarded for transformative social impact through education, spirituality, and service-oriented leadership.',
    icon: Star,
  },
  {
    title: 'Spiritual Leadership Honors',
    description:
      'Celebrated across India and abroad for peace-building, guidance, and upliftment through Vedantic teaching.',
    icon: Crown,
  },
];

const guidingThoughts = [
  'We are just like waves in the ocean longing to merge with our source of origin, that is, God whose fraction we are.',
  'Discipline and self-restraint bring peace of mind and inner happiness.',
  'The Guru removes ignorance, grants wisdom, and guides the seeker toward light.',
  'Through selfless seva, the ego softens and the divine becomes visible in all beings.',
];

const faqs = [
  {
    question: 'Who is Swami Avdheshanand Giri Ji Maharaj?',
    answer:
      'Swami Avdheshanand Giri Ji Maharaj is the Acharya Mahamandaleshwar of Juna Akhara and President of the Hindu Dharma Acharya Sabha. He is a Vedanta scholar, a spiritual guide, a prolific author, and a humanitarian leader.',
  },
  {
    question: 'What is the mission of Swami Avdheshanand G?',
    answer:
      'The mission supports the dissemination of Vedic wisdom, satsang, education, healthcare, social outreach, and humanitarian service under Swami Ji’s guidance.',
  },
  {
    question: 'Where is the main ashram located?',
    answer:
      'The main ashram presence is centered in Kankhal, Haridwar, with a wider spiritual and social footprint in other locations including Ambala and beyond.',
  },
  {
    question: 'How can devotees contribute?',
    answer:
      'Support can be offered through seva, donations, participation in programs, and by helping extend the mission’s educational, spiritual, and humanitarian work.',
  },
];

function FAQItem({
  question,
  answer,
  isOpen,
  onClick,
}: {
  question: string;
  answer: string;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <div className="border-b border-[var(--line-soft)]">
      <button
        type="button"
        onClick={onClick}
        className="group flex w-full items-center justify-between gap-6 py-6 text-left"
      >
        <span className="font-display text-lg text-[var(--text-strong)] transition-colors duration-300 group-hover:text-[var(--brand-maroon)] md:text-xl">
          {question}
        </span>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-400 ${
            isOpen
              ? 'rotate-45 border-[var(--brand-gold)] text-[var(--brand-gold)]'
              : 'border-[var(--line-strong)] text-[var(--text-soft)] group-hover:border-[var(--brand-gold)]'
          }`}
        >
          <Plus className="h-4 w-4" />
        </span>
      </button>
      <motion.div
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
      >
        <p className="max-w-2xl pb-7 text-[15px] leading-relaxed text-[var(--text-body)]">{answer}</p>
      </motion.div>
    </div>
  );
}

export default function AboutPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="pt-0">
      <PageHero
        tone="dark"
        eyebrow="Spiritual Legacy"
        title="Swami Avdheshanand"
        highlight="Giri Ji Maharaj"
        subtitle="A life rooted in tapasya, Vedantic wisdom, universal compassion, and service to humanity through Sanatan Dharma."
      />

      {/* ------------------------------------------------ Introduction */}
      <section className="section-padding grain relative overflow-hidden">
        <div className="container-custom">
          <div className="grid gap-14 lg:grid-cols-[0.9fr,1.1fr] lg:items-center lg:gap-20">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-md"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-3xl">
                <Image
                  src="/newassets/SwamiJi.png"
                  alt="His Holiness Swami Avdheshanand Giri Ji Maharaj"
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 40vw"
                  className="object-cover object-top"
                />
              </div>
              <div
                aria-hidden
                className="pointer-events-none absolute -inset-4 rounded-t-[999px] rounded-b-3xl border border-[var(--line-gold)]"
              />
              <p className="mt-10 text-center font-sanskrit text-sm text-[var(--text-soft)]">
                ॥ श्री गुरुभ्यो नमः ॥
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <SectionHeading
                eyebrow="Introduction"
                title="A Modern Voice, an Ancient Lineage"
                subtitle="Scriptural depth, practical wisdom, and humanitarian action — deeply rooted, fully present."
                align="left"
                className="mb-8"
              />
              <div className="space-y-5 text-[15.5px] leading-relaxed text-[var(--text-body)]">
                <p>
                  As Acharya Mahamandaleshwar of Juna Akhara and President of the Hindu Dharma
                  Acharya Sabha, he represents one of the most important living continuities of
                  India&rsquo;s monastic and spiritual traditions.
                </p>
                <p>
                  His work spans satsang, scripture, meditation, literature, social upliftment,
                  ecological awareness, education, and compassionate engagement with society
                  across India and the world.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-3 divide-x divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
                {[
                  { value: '50+', label: 'Books authored' },
                  { value: '500K+', label: 'Sadhus in Juna Akhara' },
                  { value: '40+', label: 'Years of service' },
                ].map((stat) => (
                  <div key={stat.label} className="px-4 py-7 text-center">
                    <p className="font-display text-3xl text-[var(--brand-maroon)]">{stat.value}</p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--text-soft)]">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Biography */}
      <section className="section-padding border-y border-[var(--line-soft)] bg-[var(--bg-sunken)]/50">
        <div className="container-custom">
          <SectionHeading
            eyebrow="Biography"
            title="A Life Shaped by Sadhana and Service"
            subtitle="The arc of Swami Ji’s life reflects renunciation, rigorous spiritual discipline, and expanding responsibility toward the world."
          />
          <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
            {biographyTimeline.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ delay: (index % 2) * 0.1, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="card-editorial p-8"
              >
                <div className="flex items-center justify-between">
                  <item.icon className="h-5 w-5 text-[var(--brand-gold)]" />
                  <span className="font-display text-sm tracking-[0.2em] text-[var(--text-faint)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-xl text-[var(--text-strong)] md:text-2xl">
                  {item.title}
                </h3>
                <span className="mt-4 block h-px w-10 bg-[var(--line-gold)]" />
                <p className="mt-4 text-[14.5px] leading-relaxed text-[var(--text-body)]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Vision + Ashram */}
      <section className="section-padding grain relative overflow-hidden">
        <div className="container-custom grid gap-16 lg:grid-cols-[1.15fr,0.85fr] lg:gap-20">
          <div>
            <SectionHeading
              eyebrow="Spiritual Vision"
              title="The Core Message"
              subtitle="Inner discipline, oneness, humility, seva, and remembrance of the divine as the basis of a meaningful life."
              align="left"
            />
            <div className="space-y-9">
              {guidingThoughts.map((thought, index) => (
                <motion.blockquote
                  key={thought}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ delay: index * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="border-l border-[var(--line-gold)] pl-7"
                >
                  <p className="font-spiritual text-xl italic leading-relaxed text-[var(--text-strong)]">
                    &ldquo;{thought}&rdquo;
                  </p>
                </motion.blockquote>
              ))}
            </div>
          </div>

          <motion.aside
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="card-night grain self-start p-9"
          >
            <div className="flex items-center gap-3 text-[var(--brand-gold-bright)]">
              <MapPin className="h-4 w-4" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.3em]">
                Ashram Presence
              </span>
            </div>
            <h3 className="mt-6 font-display text-2xl leading-snug text-[var(--text-inverse)] md:text-3xl">
              Haridwar at the heart, global in reach
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-white/55">
              From Harihar Ashram, Kankhal, to spiritual gatherings across India and abroad, the
              mission combines personal guidance, public discourse, and humanitarian participation.
            </p>
            <ul className="mt-8 space-y-5 border-t border-white/10 pt-7 text-sm leading-relaxed text-white/60">
              <li className="flex gap-3.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--brand-gold-bright)]" />
                Harihar Ashram, Kankhal, Haridwar remains the spiritual anchor for devotees and seekers.
              </li>
              <li className="flex gap-3.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--brand-gold-bright)]" />
                The mission&rsquo;s influence extends through satsangs, publications, seva programs, and education.
              </li>
              <li className="flex gap-3.5">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--brand-gold-bright)]" />
                Swami Ji&rsquo;s message is centered on unity, consciousness, compassion, and dharmic living.
              </li>
            </ul>
          </motion.aside>
        </div>
      </section>

      {/* ------------------------------------------------ Recognition */}
      <section className="section-padding border-y border-[var(--line-soft)] bg-[var(--bg-raised)]">
        <div className="container-custom">
          <SectionHeading
            eyebrow="Recognition"
            title="Honors That Reflect Impact, Not Spectacle"
            subtitle="Markers of the influence of a life committed to dharma, education, and service."
          />
          <div className="mx-auto max-w-4xl divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
            {recognitions.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: index * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="grid gap-3 py-8 md:grid-cols-[56px,1fr,1.4fr] md:items-baseline md:gap-8"
              >
                <item.icon className="h-5 w-5 text-[var(--brand-gold)]" />
                <h3 className="font-display text-xl text-[var(--text-strong)]">{item.title}</h3>
                <p className="text-[14.5px] leading-relaxed text-[var(--text-body)]">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ FAQ */}
      <section className="section-padding grain relative">
        <div className="container-custom max-w-3xl">
          <SectionHeading
            eyebrow="Frequently Asked"
            title="Questions From Seekers"
            subtitle="A concise introduction for those discovering the ashram and Swami Ji’s work for the first time."
          />
          <div className="border-t border-[var(--line-soft)]">
            {faqs.map((faq, index) => (
              <FAQItem
                key={faq.question}
                question={faq.question}
                answer={faq.answer}
                isOpen={openFaq === index}
                onClick={() => setOpenFaq((current) => (current === index ? null : index))}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
