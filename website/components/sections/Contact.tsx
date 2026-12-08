'use client';

import { motion } from 'framer-motion';
import { Mail, MapPin, Phone, Clock, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { useState } from 'react';
import api from '../../lib/api';
import { SectionHeading } from '../ui/SectionHeading';

const CONTACT_ADDRESS =
  process.env.NEXT_PUBLIC_CONTACT_ADDRESS ||
  'Harihar Ashram, Kankhal, Haridwar, Uttarakhand, India';
const CONTACT_PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || '+91 94101 60022';
const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'office@avdheshanandg.org';

const inputClasses =
  'w-full border-0 border-b border-[var(--line-strong)] bg-transparent px-0 py-3 text-[15px] text-[var(--text-strong)] placeholder:text-[var(--text-faint)] transition-colors duration-300 focus:border-[var(--brand-gold)] focus:outline-none focus:ring-0 disabled:opacity-50';

export function Contact() {
  const [formState, setFormState] = useState({
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitStatus('idle');

    try {
      await api.post('/connect', formState);
      setSubmitStatus('success');
      setStatusMessage('Your message has been sent successfully. We will be in touch soon.');
      setFormState({ fullName: '', email: '', phone: '', subject: '', message: '' });
    } catch (error) {
      setSubmitStatus('error');
      setStatusMessage('Failed to send message. Please try again later.');
      console.error('Contact form error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section-padding grain relative overflow-hidden border-t border-[var(--line-soft)]">
      <div className="container-custom">
        <SectionHeading
          eyebrow="Contact"
          title="Connect With the Mission"
          subtitle="Reach out for spiritual guidance, ashram visits, events, or any general enquiry."
        />

        <div className="mx-auto grid max-w-5xl gap-14 lg:grid-cols-[0.9fr,1.1fr] lg:gap-20">
          {/* ------------------------------------------ Details */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="divide-y divide-[var(--line-soft)] border-y border-[var(--line-soft)]">
              {[
                { icon: MapPin, title: 'Address', content: CONTACT_ADDRESS },
                { icon: Phone, title: 'Phone', content: CONTACT_PHONE },
                { icon: Mail, title: 'Email', content: CONTACT_EMAIL },
                { icon: Clock, title: 'Darshan Timings', content: 'Daily 6:00 AM - 8:00 PM' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-5 py-5">
                  <item.icon className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                      {item.title}
                    </p>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--text-strong)]">
                      {item.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="frame-editorial mt-8 overflow-hidden">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3456.789!2d78.123!3d29.945!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjnCsDU2JzQyLjAiTiA3OMKwMDcnMjIuOCJF!5e0!3m2!1sen!2sin!4v1234567890"
                width="100%"
                height="280"
                style={{ border: 0, filter: 'sepia(0.22) saturate(0.9)' }}
                allowFullScreen
                loading="lazy"
                title="Map showing Kankhal Ashram, Haridwar"
              />
            </div>
          </motion.div>

          {/* ------------------------------------------ Form */}
          <motion.form
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleSubmit}
          >
            <p className="eyebrow">Send a message</p>
            <h3 className="heading-display mt-4 text-3xl">
              We&rsquo;ll help you find the right next step
            </h3>

            <div className="mt-9 space-y-7">
              {submitStatus === 'success' && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-4 py-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 text-emerald-600" />
                  <p className="text-sm text-emerald-800">{statusMessage}</p>
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200/70 bg-red-50/80 px-4 py-3">
                  <XCircle className="mt-0.5 h-5 w-5 text-red-600" />
                  <p className="text-sm text-red-800">{statusMessage}</p>
                </div>
              )}

              <div className="grid gap-7 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                    Your name
                  </span>
                  <input
                    type="text"
                    value={formState.fullName}
                    onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                    className={inputClasses}
                    placeholder="Enter your name"
                    required
                    disabled={submitting}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                    Phone <span className="normal-case tracking-normal">(optional)</span>
                  </span>
                  <input
                    type="tel"
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    className={inputClasses}
                    placeholder="+91 XXXXX XXXXX"
                    disabled={submitting}
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                  Email address
                </span>
                <input
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  className={inputClasses}
                  placeholder="Enter your email"
                  required
                  disabled={submitting}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                  Subject
                </span>
                <input
                  type="text"
                  value={formState.subject}
                  onChange={(e) => setFormState({ ...formState, subject: e.target.value })}
                  className={inputClasses}
                  placeholder="What is this about?"
                  required
                  disabled={submitting}
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.26em] text-[var(--text-soft)]">
                  Your message
                </span>
                <textarea
                  value={formState.message}
                  onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  placeholder="Write your message here..."
                  required
                  disabled={submitting}
                />
              </label>

              <button type="submit" disabled={submitting} className="btn-primary w-full justify-center disabled:opacity-60">
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send message'
                )}
              </button>
            </div>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
