import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { buildChartGeometry } from '@almamesh/store';
import { DEMO_CHART } from '../../../lib/demoChart';
import { NorthIndianChartSVG } from '../../chart/NorthIndianChartSVG';

interface SignRow {
  readonly name: string;
  readonly value: string;
}

const PANEL = 'rounded-xl border border-ui-border/60 bg-background-primary/65 p-4';

/** Drawn at this width so the planet labels keep a readable size in the card. */
const KUNDLI_SIZE_PX = 264;

const SAMPLE_KUNDLI = buildChartGeometry(DEMO_CHART);

/**
 * The example card under the hero. It shows what a visitor gets: their signs,
 * their kundli and the period they are in now, drawn from `DEMO_CHART`.
 * Hidden from screen readers, and it adds no heading to the page.
 */
export function SampleChartCard(): ReactElement {
  const { t } = useTranslation('landing');
  const whatItems = t('what.items', { returnObjects: true }) as string[];

  return (
    <div
      aria-hidden="true"
      data-testid="hero-sample-chart"
      className="mt-14 w-full max-w-5xl rounded-2xl border border-accent-gold/25 bg-background-secondary/80 p-5 text-left shadow-[0_24px_64px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ui-border/60 pb-3.5 text-sm">
        <div className="flex items-center gap-2.5 font-medium text-text-primary">
          <span className="h-2 w-2 rounded-full bg-accent-gold shadow-[0_0_8px_rgba(201,162,75,0.8)]" />
          {t('hero.sample.title')}
        </div>
        <span className="rounded-full border border-accent-gold/30 bg-accent-gold/10 px-2.5 py-0.5 text-xs text-accent-gold">
          {t('hero.sample.madeUp')}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SignsPanel />
        <KundliPanel />
        <PeriodPanel />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-ui-border/50 pt-3.5">
        {whatItems.map((item) => (
          <span
            key={item}
            className="rounded-full border border-ui-border/60 bg-background-primary/50 px-3 py-1 text-xs text-text-secondary"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function PanelTitle({ children }: { readonly children: ReactNode }): ReactElement {
  return <p className="text-sm font-semibold text-accent-gold">{children}</p>;
}

function SignsPanel(): ReactElement {
  const { t } = useTranslation('landing');
  const signs = t('hero.sample.signs', { returnObjects: true }) as SignRow[];

  return (
    <div className={PANEL}>
      <PanelTitle>{t('hero.sample.signsTitle')}</PanelTitle>
      <div className="mt-3 space-y-3">
        {signs.map(({ name, value }) => (
          <div key={name} className="border-b border-ui-border/40 pb-3 last:border-b-0 last:pb-0">
            <p className="text-xs text-text-muted">{name}</p>
            <p className="mt-0.5 font-display text-lg leading-tight text-text-primary">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function KundliPanel(): ReactElement {
  const { t } = useTranslation('landing');

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-accent-gold/25 bg-[radial-gradient(circle_at_50%_50%,rgba(201,162,75,0.12),rgba(13,18,36,0.9)_75%)] p-4 text-center">
      <div className="flex w-full items-baseline justify-between gap-2">
        <PanelTitle>{t('hero.sample.kundliTitle')}</PanelTitle>
        <span className="text-xs text-text-muted">{t('hero.sample.kundliNote')}</span>
      </div>
      <NorthIndianChartSVG geometry={SAMPLE_KUNDLI} size={KUNDLI_SIZE_PX} />
      <p className="text-xs text-text-secondary">{t('hero.sample.kundliCaption')}</p>
    </div>
  );
}

function PeriodPanel(): ReactElement {
  const { t } = useTranslation('landing');
  const mahadasha = DEMO_CHART.dashas.current_maha;
  const start = new Date(mahadasha?.start_date ?? 0);
  const end = new Date(mahadasha?.end_date ?? 0);
  const elapsed = (Date.now() - start.getTime()) / (end.getTime() - start.getTime());

  return (
    <div className={PANEL}>
      <PanelTitle>{t('hero.sample.periodTitle')}</PanelTitle>
      <div className="mt-3 rounded-lg border border-accent-gold/25 bg-accent-gold/5 p-3">
        <p className="font-display text-lg leading-tight text-text-primary">{t('hero.sample.period')}</p>
        <p className="mt-1 text-sm text-accent-gold">
          {start.getUTCFullYear()} – {end.getUTCFullYear()}
        </p>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-background-secondary">
          <div
            className="h-full rounded-full bg-accent-gold"
            style={{ width: `${Math.min(1, elapsed) * 100}%` }}
          />
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-text-secondary">{t('hero.sample.periodCaption')}</p>
    </div>
  );
}
