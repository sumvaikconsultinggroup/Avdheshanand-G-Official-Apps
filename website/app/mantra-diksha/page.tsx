'use client';

import { FormEvent, useState } from 'react';
import { PageHero } from '@/components/ui/PageHero';
import api from '@/lib/api';

export default function MantraDikshaPage() {
  const [nationality, setNationality] = useState('Indian');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('sending');
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await api.post('/mantra-diksha', form);
      const ok = response.data?.success !== false;
      if (!ok) {
        setStatus('error');
        setMessage(response.data?.message || 'The registration could not be saved.');
        return;
      }
      setStatus('sent');
      setMessage('Your request is with the ashram. It will appear in the admin app and the dashboard.');
      event.currentTarget.reset();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      setStatus('error');
      setMessage(err.response?.data?.message || 'The registration could not be saved.');
    }
  };

  const indian = nationality.trim().toLowerCase() === 'indian' || nationality.trim().toLowerCase() === 'india';

  return (
    <>
      <PageHero
        eyebrow="Diksha"
        title="Mantra Diksha"
        subtitle="The same registration the devotee app sends. Submissions are reviewed in the admin app and the dashboard."
      />
      <section className="container-custom section-padding max-w-3xl">
        <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-stone-200 bg-white p-6">
          <Field label="Full name" name="fullName" required />
          <Field label="Date of birth" name="dateOfBirth" type="date" required />
          <label className="block text-sm text-stone-700">
            Gender
            <select name="gender" required className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-3">
              <option value="">Select</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
          <label className="block text-sm text-stone-700">
            Nationality
            <input
              name="nationality"
              value={nationality}
              onChange={(event) => setNationality(event.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-3"
            />
          </label>
          <Field label="Mobile number" name="mobileNumber" required />
          <Field label="Email" name="email" type="email" required />
          <Field label="WhatsApp number" name="whatsappNumber" />
          {indian ? (
            <>
              <Field label="Aadhaar number" name="aadhaarNumber" required />
              <label className="block text-sm text-stone-700">
                Aadhaar document
                <input name="aadhaarDocument" type="file" required accept="image/*,.pdf" className="mt-1 w-full" />
              </label>
            </>
          ) : (
            <>
              <Field label="Passport number" name="passportNumber" required />
              <label className="block text-sm text-stone-700">
                Passport document
                <input name="passportDocument" type="file" required accept="image/*,.pdf" className="mt-1 w-full" />
              </label>
            </>
          )}
          <label className="block text-sm text-stone-700">
            Recent photo
            <input name="recentPhoto" type="file" accept="image/*" className="mt-1 w-full" />
          </label>
          <label className="block text-sm text-stone-700">
            Spiritual intent
            <textarea name="spiritualIntent" rows={4} className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-3" />
          </label>
          <button
            type="submit"
            disabled={status === 'sending'}
            className="w-full rounded-full bg-[#9D1F1C] px-5 py-3 text-white disabled:opacity-60"
          >
            {status === 'sending' ? 'Sending…' : 'Submit request'}
          </button>
          {message ? <p className="text-sm text-stone-700">{message}</p> : null}
        </form>
      </section>
    </>
  );
}

function Field({
  label,
  name,
  type = 'text',
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm text-stone-700">
      {label}
      <input name={name} type={type} required={required} className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-3" />
    </label>
  );
}
