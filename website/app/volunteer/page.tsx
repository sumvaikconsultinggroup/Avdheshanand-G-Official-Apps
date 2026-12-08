'use client';

import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle,
  Loader2,
  MapPin,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';

const volunteerAreas = [
  {
    title: 'Kumbh Mela Seva',
    description:
      "Join the sacred service during Maha Kumbh — from devotee assistance to environmental stewardship at the world's largest gathering.",
    icon: Calendar,
    volunteers: '5,000+',
  },
  {
    title: 'Ashram Seva',
    description:
      'Contribute to daily operations at Harihar Ashram, Kankhal — hospitality, kitchen service, maintenance, and spiritual program support.',
    icon: MapPin,
    volunteers: '500+',
  },
  {
    title: 'Community Outreach',
    description:
      'Participate in healthcare camps, food distribution drives, and education programs in underserved communities across India.',
    icon: Users,
    volunteers: '1,000+',
  },
];

const impactStats = [
  { value: '5,000+', label: 'Active Volunteers' },
  { value: '100+', label: 'Events Organized' },
  { value: '50+', label: 'Cities Reached' },
  { value: '50,000+', label: 'Lives Touched' },
];

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  age: string;
  occupationType: string;
  occupation: string;
  skills: string[];
  availability: string[];
  motivation: string;
  consent: boolean;
}

const OCCUPATION_TYPES = [
  { value: 'student', label: 'Student' },
  { value: 'employed', label: 'Employed' },
  { value: 'self-employed', label: 'Self-Employed' },
  { value: 'homemaker', label: 'Homemaker' },
  { value: 'retired', label: 'Retired' },
  { value: 'unemployed', label: 'Not Working' },
];

const SKILL_OPTIONS = [
  'Event Support',
  'Hospitality',
  'Teaching',
  'Medical / First Aid',
  'Media & Content',
  'Cooking / Annadan',
  'Technology',
  'Coordination',
];

const emptyForm: FormData = {
  fullName: '',
  email: '',
  phone: '',
  age: '',
  occupationType: '',
  occupation: '',
  skills: [],
  availability: [],
  motivation: '',
  consent: false,
};

const fieldLabel =
  'mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]';
const fieldInput =
  'w-full border-0 border-b border-[var(--line-strong)] bg-transparent px-0 py-3 text-[15px] text-[var(--text-strong)] placeholder:text-[var(--text-faint)] transition-colors duration-300 focus:border-[var(--brand-gold)] focus:outline-none focus:ring-0 disabled:opacity-50';

export default function VolunteerPage() {
  const { t } = useTranslation('volunteer');
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const toggleListValue = (field: 'availability' | 'skills', option: string) => {
    setFormData((previous) => ({
      ...previous,
      [field]: previous[field].includes(option)
        ? previous[field].filter((value) => value !== option)
        : [...previous[field], option],
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    // Client-side checks mirroring the backend contract
    if (formData.motivation.trim().length < 50) {
      setSubmitStatus('error');
      setStatusMessage('Please share at least 50 characters about your motivation to serve.');
      return;
    }
    if (formData.skills.length === 0) {
      setSubmitStatus('error');
      setStatusMessage('Please select at least one skill or area you can help with.');
      return;
    }
    if (formData.availability.length === 0) {
      setSubmitStatus('error');
      setStatusMessage('Please select your availability.');
      return;
    }
    if (!formData.consent) {
      setSubmitStatus('error');
      setStatusMessage('Please accept the consent to proceed.');
      return;
    }

    setSubmitting(true);
    setSubmitStatus('idle');

    try {
      const response = await api.post('/volunteer', {
        ...formData,
        age: Number(formData.age),
        motivation: formData.motivation.trim(),
      });
      if (response.data?.success === false) {
        throw new Error(response.data?.message || 'Submission failed');
      }
      setSubmitStatus('success');
      setStatusMessage('Thank you for your interest in volunteering. Our team will reach out soon.');
      setFormData(emptyForm);

      setTimeout(() => {
        setSubmitStatus('idle');
        setStatusMessage('');
      }, 6000);
    } catch (error: unknown) {
      setSubmitStatus('error');
      const apiMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStatusMessage(
        apiMessage || 'We could not submit your application right now. Please try again shortly.'
      );
      console.error('Volunteer form error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        tone="dark"
        eyebrow={t('hero.sanskritTitle')}
        title={t('hero.title')}
        highlight={t('hero.titleHighlight')}
        subtitle={t('hero.subtitle')}
        actions={
          <>
            <a href="#register" className="btn-gold">
              {t('hero.ctaJoin')}
            </a>
            <a href="#areas" className="btn-outline-light">
              {t('hero.ctaLearn')}
            </a>
          </>
        }
      />

      {/* Impact — ledger strip */}
      <section className="border-b border-[var(--line-soft)]">
        <div className="container-custom">
          <div className="grid grid-cols-2 divide-x divide-[var(--line-soft)] lg:grid-cols-4">
            {impactStats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.07, duration: 0.7 }}
                className={`px-6 py-10 text-center md:py-14 ${index >= 2 ? 'border-t border-[var(--line-soft)] lg:border-t-0' : ''}`}
              >
                <p className="font-display text-3xl text-[var(--brand-maroon)] md:text-4xl">
                  {stat.value}
                </p>
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--text-soft)]">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Areas */}
      <section id="areas" className="section-padding grain relative">
        <div className="container-custom">
          <SectionHeading
            eyebrow="Volunteer areas"
            title="Ways to Serve"
            subtitle="Each opportunity is a clear participation path — where your time and energy can help most."
          />
          <div className="grid gap-6 lg:grid-cols-3">
            {volunteerAreas.map((area, index) => (
              <motion.article
                key={area.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: index * 0.08, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="card-editorial flex flex-col p-8"
              >
                <div className="flex items-center justify-between">
                  <area.icon className="h-5 w-5 text-[var(--brand-gold)]" />
                  <span className="font-display text-sm tracking-[0.2em] text-[var(--text-faint)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-2xl leading-snug text-[var(--text-strong)]">
                  {area.title}
                </h3>
                <span className="mt-4 block h-px w-10 bg-[var(--line-gold)]" />
                <p className="mt-4 flex-1 text-sm leading-relaxed text-[var(--text-body)]">
                  {area.description}
                </p>
                <p className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-maroon)]">
                  <Users className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                  {area.volunteers} volunteers
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Register */}
      <section id="register" className="border-t border-[var(--line-soft)] bg-[var(--bg-raised)]">
        <div className="container-custom grid gap-0 lg:grid-cols-[0.9fr,1.1fr]">
          {/* Why volunteer — night panel */}
          <div className="bg-night-section grain relative -mx-5 flex flex-col justify-center px-5 py-16 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-14 lg:py-24">
            <p className="eyebrow text-[var(--brand-gold-bright)]">Why volunteer</p>
            <h2 className="heading-display mt-5 text-3xl text-[var(--text-inverse)] md:text-4xl">
              Seva as Lived Practice
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/55">
              Volunteering here is not a utility task but a spiritual offering grounded in
              humility, care, and participation.
            </p>
            <ul className="mt-9 space-y-5 border-t border-white/10 pt-8 text-sm leading-relaxed text-white/60">
              {[
                'Serve devotees, communities, and ashram initiatives with presence and dignity.',
                'Learn directly through participation in dharmic and humanitarian work.',
                'Offer time, attention, and skills where they can create measurable impact.',
              ].map((point) => (
                <li key={point} className="flex gap-3.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--brand-gold-bright)]" />
                  {point}
                </li>
              ))}
            </ul>
            <blockquote className="mt-10 border-l border-[#c99b3f]/50 pl-6">
              <p className="font-spiritual text-xl italic leading-relaxed text-[#ecd9ae]">
                &ldquo;Seva is not only action. It is a way of softening the ego and widening the heart.&rdquo;
              </p>
            </blockquote>
          </div>

          {/* Application form */}
          <div className="py-16 lg:py-24 lg:pl-16">
            <p className="eyebrow">Application</p>
            <h2 className="heading-display mt-5 text-3xl">{t('register.title')}</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-soft)]">
              {t('register.subtitle')}
            </p>

            {submitStatus === 'success' && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-7 flex items-start gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-4 py-3.5"
              >
                <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
                <p className="text-sm text-emerald-800">{statusMessage}</p>
              </motion.div>
            )}

            {submitStatus === 'error' && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-7 flex items-start gap-3 rounded-xl border border-red-200/70 bg-red-50/80 px-4 py-3.5"
              >
                <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                <p className="text-sm text-red-800">{statusMessage}</p>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="mt-9 space-y-7">
              <div className="grid gap-7 md:grid-cols-2">
                <div>
                  <label className={fieldLabel}>{t('register.fullName')}</label>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={formData.fullName}
                    onChange={(event) => setFormData({ ...formData, fullName: event.target.value })}
                    className={fieldInput}
                    required
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className={fieldLabel}>{t('register.emailAddress')}</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                    className={fieldInput}
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="grid gap-7 md:grid-cols-2">
                <div>
                  <label className={fieldLabel}>{t('register.phoneNumber')}</label>
                  <input
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={(event) => setFormData({ ...formData, phone: event.target.value })}
                    className={fieldInput}
                    required
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className={fieldLabel}>Age</label>
                  <input
                    type="number"
                    min={18}
                    max={100}
                    placeholder="Must be 18 or above"
                    value={formData.age}
                    onChange={(event) => setFormData({ ...formData, age: event.target.value })}
                    className={fieldInput}
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="grid gap-7 md:grid-cols-2">
                <div>
                  <label className={fieldLabel}>Occupation type</label>
                  <select
                    value={formData.occupationType}
                    onChange={(event) => setFormData({ ...formData, occupationType: event.target.value })}
                    className={`${fieldInput} cursor-pointer`}
                    required
                    disabled={submitting}
                  >
                    <option value="">Select occupation type</option>
                    {OCCUPATION_TYPES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={fieldLabel}>
                    Occupation <span className="normal-case tracking-normal">(if working)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Teacher, Engineer"
                    value={formData.occupation}
                    onChange={(event) => setFormData({ ...formData, occupation: event.target.value })}
                    className={fieldInput}
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label className={fieldLabel}>Skills &amp; areas you can help with</label>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {SKILL_OPTIONS.map((option) => {
                    const checked = formData.skills.includes(option);
                    return (
                      <label
                        key={option}
                        className={`cursor-pointer rounded-full border px-4 py-2 text-[13px] font-medium transition-all duration-300 ${
                          checked
                            ? 'border-[var(--brand-maroon)] bg-[var(--brand-maroon)] text-[#f4ead8]'
                            : 'border-[var(--line-strong)] text-[var(--text-body)] hover:border-[var(--brand-gold)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => toggleListValue('skills', option)}
                          disabled={submitting}
                        />
                        {option}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={fieldLabel}>Availability</label>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {['Weekdays', 'Weekends', 'Flexible'].map((option) => {
                    const checked = formData.availability.includes(option);
                    return (
                      <label
                        key={option}
                        className={`cursor-pointer rounded-full border px-5 py-2.5 text-[13px] font-medium transition-all duration-300 ${
                          checked
                            ? 'border-[var(--brand-maroon)] bg-[var(--brand-maroon)] text-[#f4ead8]'
                            : 'border-[var(--line-strong)] text-[var(--text-body)] hover:border-[var(--brand-gold)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => toggleListValue('availability', option)}
                          disabled={submitting}
                        />
                        {option}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={fieldLabel}>
                  Your motivation to serve{' '}
                  <span
                    className={`normal-case tracking-normal ${
                      formData.motivation.trim().length >= 50
                        ? 'text-emerald-600'
                        : 'text-[var(--text-faint)]'
                    }`}
                  >
                    ({formData.motivation.trim().length}/50 characters minimum)
                  </span>
                </label>
                <textarea
                  rows={4}
                  placeholder="Share your motivation to serve and any relevant experience (at least 50 characters)..."
                  value={formData.motivation}
                  onChange={(event) => setFormData({ ...formData, motivation: event.target.value })}
                  className={`${fieldInput} resize-none`}
                  required
                  disabled={submitting}
                />
              </div>

              <label className="flex items-start gap-3 text-sm leading-relaxed text-[var(--text-body)]">
                <input
                  type="checkbox"
                  checked={formData.consent}
                  onChange={(event) => setFormData({ ...formData, consent: event.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#a9812e]"
                  required
                  disabled={submitting}
                />
                I consent to being contacted by the seva team and to my details being used for
                volunteer coordination.
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full justify-center py-4 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {t('register.submitting')}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {t('register.submitApplication')}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
