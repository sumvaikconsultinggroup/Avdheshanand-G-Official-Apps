import { Metadata } from 'next';
import { PageHero } from '@/components/ui/PageHero';

export const metadata: Metadata = {
  title: 'Terms of Service | Swami Avdheshanand G',
  description: 'Terms of service for the Swami Avdheshanand G web and mobile platforms.',
};

const sections = [
  {
    title: 'Use of Platform',
    body: 'By using this platform, you agree to use services lawfully and respectfully. Misuse, unauthorized access attempts, and harmful activity are prohibited.',
  },
  {
    title: 'Content and Availability',
    body: 'We work to keep information accurate and services available, but features may change or be interrupted without notice during maintenance or operational updates.',
  },
  {
    title: 'Donations and Registrations',
    body: 'Donation processing and event registration flows may involve third-party services. You are responsible for providing accurate information and reviewing transaction details before submission.',
  },
  {
    title: 'Limitation of Liability',
    body: 'To the maximum extent permitted by law, the platform is provided "as is" without guarantees of uninterrupted operation, and liability is limited for indirect or consequential losses.',
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen">
      <PageHero
        eyebrow="Policy"
        title="Terms of"
        highlight="Service"
        subtitle="The operating terms, responsibilities, and usage expectations for the web and mobile platforms."
      />
      <div className="section-padding grain relative">
        <div className="container-custom max-w-3xl">
          <p className="mb-12 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--brand-gold)]">
            Effective date: April 4, 2026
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
