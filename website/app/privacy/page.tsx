import { Metadata } from 'next';
import { PageHero } from '@/components/ui/PageHero';

export const metadata: Metadata = {
  title: 'Privacy Policy | Swami Avdheshanand G',
  description: 'Privacy policy for the Swami Avdheshanand G web and mobile platforms.',
};

const sections = [
  {
    title: 'Information We Collect',
    body: 'We collect information you provide directly, including contact details, volunteer form submissions, event registrations, and donation details needed to process requests securely.',
  },
  {
    title: 'How We Use Information',
    body: 'We use your information to manage services, communicate updates, improve platform experience, support mission activities, and maintain safety and fraud prevention controls.',
  },
  {
    title: 'Data Sharing',
    body: 'We do not sell personal information. We may share limited data with trusted service providers for operations such as hosting, secure payments, and analytics under contractual safeguards.',
  },
  {
    title: 'Your Choices',
    body: 'You may request correction or deletion of personal data where legally permitted. For requests, contact us through the platform contact form.',
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen">
      <PageHero
        eyebrow="Policy"
        title="Privacy"
        highlight="Policy"
        subtitle="How platform data is collected, protected, and used across the website and connected products."
      />
      <div className="section-padding grain relative">
        <div className="container-custom max-w-3xl">
          <p className="mb-12 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-gold)]">
            Last updated: April 4, 2026
          </p>

          <div className="space-y-14">
            {sections.map((section, index) => (
              <section key={section.title} className="grid gap-4 md:grid-cols-[56px,1fr] md:gap-10">
                <span className="font-display text-sm tracking-[0.2em] text-[var(--text-faint)]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h2 className="font-display text-2xl text-[var(--text-strong)]">{section.title}</h2>
                  <span className="mt-4 block h-px w-10 bg-[var(--line-gold)]" />
                  <p className="mt-4 text-[15px] leading-relaxed text-[var(--text-body)]">
                    {section.body}
                  </p>
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
