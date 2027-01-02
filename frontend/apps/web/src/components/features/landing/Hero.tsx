import { Suspense, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn, buttonVariants } from '../../ui';
import { useChartCta } from '../../../hooks/useChartCta';
import { usePortablePersistence } from '../../../hooks/usePortablePersistence';
import { HeroForceField } from './HeroForceField';
import { SampleChartCard } from './SampleChartCard';
import { GITHUB_URL, GithubMark } from './LandingFooter';
import { lazyWithRetry } from '../../../lib/lazyWithRetry';

// Lazy so the landing chunk stays small: the restore flow (backup service,
// dialogs) only loads for a first-time visitor, after the hero has painted.
const RestoreFromBackup = lazyWithRetry(async () => {
  const { RestoreFromBackup: Restore } = await import('../backup/RestoreFromBackup');
  return { default: () => <Restore className="mt-2" /> };
}, 'RestoreFromBackup');

/**
 * Above-the-fold hero: the approved headline + subhead + the single committing
 * CTA, set over the signature force-field (static fixture, no engine). The text
 * paints immediately; the WebGL scene hydrates lazily behind it.
 *
 * The CTA is adaptive (`useChartCta`): a first-time visitor gets "Make my free
 * chart" → onboarding (prewarming the engine on intent); a returning visitor
 * with a saved chart gets "Open my chart" → straight to the dashboard.
 *
 * A first-time visitor also gets "Restore from a backup": someone moving to a
 * new phone restores their file here instead of creating a chart first. While
 * the browser refuses storage a restore could not be saved, so it is not offered.
 * Someone who saved a chart here before then reads why AlmaMesh can't open it.
 *
 * `children` stand right under the example chart.
 */
export function Hero({ children }: { readonly children?: ReactNode }): ReactElement {
  const { t } = useTranslation('landing');
  const { to, labelKey, intentProps } = useChartCta();
  const persistence = usePortablePersistence();
  const canSave = persistence !== 'blocked' && persistence !== 'unavailable';

  return (
    <section className="relative isolate overflow-hidden">
      {/* Decorative force-field backdrop (engine-free, aria-hidden). */}
      <HeroForceField />

      {/* Subtle architectural celestial astrolabe rings so the observatory atmosphere
          shines even before WebGL hydrates or in headless/reduced-motion views. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <div className="h-[680px] w-[680px] rounded-full border border-accent-gold/15 bg-[radial-gradient(circle_at_50%_50%,rgba(201,162,75,0.10),rgba(58,79,176,0.08)_45%,transparent_72%)]" />
        <div className="absolute h-[500px] w-[500px] rounded-full border border-dashed border-accent-gold/20" />
        <div className="absolute h-[340px] w-[340px] rounded-full border border-accent-indigo/25" />
      </div>

      {/* Vertical vignette: darker top-and-bottom to seat the hero in the page. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background-primary/40 via-background-primary/15 to-background-primary"
      />

      {/* Radial scrim centered on the text block: darkest directly behind the
          headline/subhead (over the force-field's bright core) and fading to
          transparent toward the edges, so the copy stays legible while the
          animation still shows through around it. Token-tinted, no hardcoded hex. */}
      <div
        aria-hidden="true"
        data-testid="hero-text-scrim"
        className="pointer-events-none absolute inset-0 bg-background-primary/75 [mask-image:radial-gradient(ellipse_54%_38%_at_50%_32%,#000_0%,#000_30%,transparent_72%)] [-webkit-mask-image:radial-gradient(ellipse_54%_38%_at_50%_32%,#000_0%,#000_30%,transparent_72%)]"
      />

      <div className="relative mx-auto flex min-h-[88vh] w-full max-w-6xl flex-col items-center justify-center px-5 pt-14 pb-20 text-center md:px-8">
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent-gold/35 bg-accent-gold/10 px-4 py-1.5 text-xs uppercase tracking-[0.22em] text-accent-gold shadow-[0_0_24px_rgba(201,162,75,0.15)]">
          <span className="h-1.5 w-1.5 rounded-full bg-accent-gold" aria-hidden="true" />
          {t('hero.microcopy')}
        </p>

        <h1 className="max-w-4xl font-display text-4xl font-light leading-[1.06] tracking-tight text-text-primary sm:text-5xl md:text-6xl lg:text-7xl">
          {t('hero.headline')}
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
          {t('hero.subhead')}
        </p>

        <div className="mt-8 flex flex-col items-center gap-3.5">
          <Link
            to={to}
            {...intentProps}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'lg' }),
              'px-8 text-base shadow-[0_8px_40px_-8px_rgba(201,162,75,0.55)]',
            )}
            data-testid="hero-cta"
          >
            {t(`hero.${labelKey}`)}
          </Link>

          {labelKey === 'cta' && canSave && (
            <Suspense fallback={null}>
              <RestoreFromBackup />
            </Suspense>
          )}
          {persistence === 'blocked' && (
            <p data-testid="hero-storage-blocked" className="max-w-md text-sm text-text-secondary">
              {t('common:storage_blocked.saved_before')}
            </p>
          )}

          {/* Goodwill signal: free, open source, no accounts — one click to the repo. */}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ui-border/60 bg-background-primary/50 px-4 py-1.5 text-xs text-text-secondary backdrop-blur-sm transition-colors hover:border-accent-gold/60 hover:text-accent-gold-bright"
            data-testid="hero-github-badge"
          >
            <GithubMark className="h-3.5 w-3.5" />
            {t('hero.openSource')}
          </a>
        </div>

        <SampleChartCard />
        {children}
      </div>

      {/* Fade the hero into the next section. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background-primary"
      />
    </section>
  );
}
