'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function KontaktPage() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('sending');

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(e.currentTarget),
      });
      const data = await res.json();
      setStatus(data.success ? 'success' : 'error');
    } catch {
      setStatus('error');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-dd-paper">
      <SiteHeader />

      {/* Main */}
      <main className="flex-1 px-6 py-16">
        <div className="mx-auto max-w-lg">
          <h1 className="mb-2 text-3xl font-bold text-dd-ink">
            Kontakt oss
          </h1>
          <p className="mb-10 text-[#231C1699]">
            Spørsmål om priser, manglende disker eller noe annet? Vi hører fra deg.
          </p>

          {status === 'success' ? (
            <div className="rounded-3xl bg-[#E3F3EC] px-8 py-10 text-center">
              <div className="mb-3 text-4xl">✓</div>
              <p className="text-lg font-bold text-dd-ink">
                Takk! Vi svarer deg snart.
              </p>
              <Link
                href="/"
                className="mt-6 inline-block text-sm font-semibold text-dd-ink underline underline-offset-4 hover:opacity-75"
              >
                Tilbake til forsiden
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <input type="hidden" name="access_key" value="59b0b06c-b13d-44dd-baf5-b0081e2db0a5" />
              <input type="hidden" name="subject" value="Ny melding fra discdrop.net" />
              <input type="hidden" name="to" value="kontakt@discdrop.net" />

              <div className="space-y-1.5">
                <label htmlFor="name" className="block text-sm font-semibold text-dd-ink">
                  Navn
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  placeholder="Ditt navn"
                  className="w-full rounded-xl border border-dd-line bg-white px-4 py-3 text-sm text-dd-ink placeholder:text-[#231C1677] outline-none transition"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-semibold text-dd-ink">
                  E-post
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="din@epost.no"
                  className="w-full rounded-xl border border-dd-line bg-white px-4 py-3 text-sm text-dd-ink placeholder:text-[#231C1677] outline-none transition"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="message" className="block text-sm font-semibold text-dd-ink">
                  Melding
                </label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={5}
                  placeholder="Hva vil du si?"
                  className="w-full rounded-xl border border-dd-line bg-white px-4 py-3 text-sm text-dd-ink placeholder:text-[#231C1677] outline-none transition resize-none"
                />
              </div>

              {status === 'error' && (
                <p className="rounded-xl border-2 border-dd-flame bg-dd-flame/10 px-4 py-3 text-sm text-dd-flame">
                  Noe gikk galt. Prøv igjen, eller send en e-post til{' '}
                  <a href="mailto:kontakt@discdrop.net" className="underline">
                    kontakt@discdrop.net
                  </a>
                  .
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'sending'}
                className="dd-cta w-full px-6 py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === 'sending' ? 'Sender…' : 'Send melding'}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Footer */}
      <SiteFooter hideLink="kontakt" />
    </div>
  );
}
