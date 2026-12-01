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
    <div className="flex min-h-screen flex-col bg-dd-sand font-body text-dd-ink">
      <SiteHeader />

      {/* Main */}
      <main className="flex-1 px-4 pb-14 pt-6 md:px-8 md:pt-10">
        <div className="mx-auto max-w-lg">
          <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">Kontakt oss</h1>
          <p className="mb-6 mt-2 text-[15px] leading-relaxed text-dd-ink-2">
            Spørsmål om priser, manglende disker eller noe annet? Vi hører fra deg.
          </p>

          {status === 'success' ? (
            <div className="rounded-3xl bg-dd-paper px-8 py-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E3F3EC] text-2xl text-dd-drop">✓</div>
              <p className="font-display text-xl font-bold tracking-[-0.03em] text-dd-ink">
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
            <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl bg-dd-paper p-5 md:p-7">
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
                  className="w-full rounded-2xl border border-dd-line bg-dd-sand/40 px-4 py-3 text-[15px] text-dd-ink placeholder:text-dd-muted outline-none transition focus:border-dd-ink/50"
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
                  className="w-full rounded-2xl border border-dd-line bg-dd-sand/40 px-4 py-3 text-[15px] text-dd-ink placeholder:text-dd-muted outline-none transition focus:border-dd-ink/50"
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
                  className="w-full rounded-2xl border border-dd-line bg-dd-sand/40 px-4 py-3 text-[15px] text-dd-ink placeholder:text-dd-muted outline-none transition focus:border-dd-ink/50 resize-none"
                />
              </div>

              {status === 'error' && (
                <p className="rounded-2xl bg-dd-dune px-4 py-3 text-sm text-dd-rust">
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
                className="flex h-12 w-full items-center justify-center rounded-2xl bg-dd-flame px-6 text-[15px] font-bold text-dd-ink transition-colors hover:bg-[#e05c10] disabled:cursor-not-allowed disabled:opacity-60"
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
