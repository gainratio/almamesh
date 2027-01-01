import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

/** WHERE it works — which devices and which languages, side by side. */
export function WhereItWorksSection(): ReactElement {
  const { t } = useTranslation('landing');

  return (
    <section className="relative mx-auto w-full max-w-6xl px-5 py-24 md:px-8" aria-labelledby="where-title">
      <div className="mb-14 max-w-2xl">
        <p className="mb-3 text-xs uppercase tracking-[0.24em] text-accent-gold">06</p>
        <h2
          id="where-title"
          className="font-display text-3xl font-light leading-tight text-text-primary sm:text-4xl"
        >
          {t('where.title')}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-ui-border bg-background-secondary p-8">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-accent-gold/70">{t('where.devicesLabel')}</p>
          <p className="mt-4 text-lg leading-relaxed text-text-body">{t('where.devices')}</p>
        </div>
        <div className="rounded-xl border border-accent-gold/30 bg-accent-gold/5 p-8">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-accent-gold/70">{t('where.languagesLabel')}</p>
          <p className="mt-4 text-lg leading-relaxed text-text-body">{t('where.languages')}</p>
        </div>
      </div>
    </section>
  );
}
