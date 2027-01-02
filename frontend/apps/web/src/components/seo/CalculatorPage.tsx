import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { LandingFooter, LandingNav } from '../features/landing';
import { Faq, type FaqItem } from './Faq';

const SECTION_TITLE = 'mt-10 text-2xl font-semibold';
const TEXT_LINK = 'text-accent-gold-bright underline';

/** The same page in the other languages: separate files in `public/<lang>/<slug>/`. */
const TRANSLATIONS = [
  { lang: 'hi', label: 'हिन्दी में पढ़ें' },
  { lang: 'es', label: 'Leer en español' },
  { lang: 'pt', label: 'Ler em português' },
] as const;

interface CalculatorPageProps {
  readonly slug: string;
  readonly title: string;
  readonly intro: string;
  /** What a visitor gets without setting up an AI. Nothing else belongs in this list. */
  readonly items: readonly string[];
  readonly faq: readonly FaqItem[];
}

/** A page people find through a search engine. Each one brings its own words; what all six share is here. */
export function CalculatorPage({ slug, title, intro, items, faq }: CalculatorPageProps): ReactElement {
  return (
    <div className="min-h-screen bg-observatory font-sans text-text-primary antialiased">
      <LandingNav />
      <main className="mx-auto max-w-3xl px-5 py-24">
        <p className="text-sm uppercase tracking-widest text-text-muted">Traditional Indian astrology</p>
        <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-5 text-lg text-text-secondary">{intro}</p>
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          {TRANSLATIONS.map(({ lang, label }) => (
            <a key={lang} href={`/${lang}/${slug}/`} lang={lang} className={TEXT_LINK}>
              {label}
            </a>
          ))}
        </p>

        <h2 className={SECTION_TITLE}>What you get</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-text-secondary">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-4 text-text-secondary">
          If you connect your own AI, it can also write about your chart and answer your questions. Everything above
          works without it.
        </p>

        <h2 className={SECTION_TITLE}>Your chart is made on your own device</h2>
        <p className="mt-4 text-text-secondary">
          Your own phone or computer does the calculating. Birth dates, birth times and charts stay on your device
          unless you turn on the optional AI. The place name you type goes to Open-Meteo, a free place-search service,
          together with the language of the page. Once the chart program has downloaded, the app works without internet.
          The code is public, so anyone can check how a chart is calculated.
        </p>
        <p className="mt-4 text-text-secondary">
          The{' '}
          <Link to="/privacy" className={TEXT_LINK}>
            privacy policy
          </Link>{' '}
          lists everything that goes over the internet.
        </p>

        <Link
          className="mt-10 inline-flex rounded-full bg-accent-gold px-6 py-3 font-semibold text-background-primary transition-colors hover:bg-accent-gold-bright"
          to="/onboarding"
        >
          Make my free chart
        </Link>
        <p className="mt-4 text-sm text-text-muted">
          Astrology is offered for reflection, not as medical, legal, or financial advice.
        </p>
        <Faq items={faq} />
      </main>
      <LandingFooter />
    </div>
  );
}
