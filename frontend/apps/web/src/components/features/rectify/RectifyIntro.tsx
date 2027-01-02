/**
 * First screen of the birth-time check.
 *
 * Someone who answered "I don't know" during setup lands here the moment their
 * chart is saved, so the chart comes first and the check second. Everyone else
 * opened the check on purpose, from Settings or from their chart.
 */
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { SeeMyChart } from '../../shared/SeeMyChart';
import { buttonVariants } from '../../ui';

export interface RectifyIntroProps {
  fromSetup: boolean;
  onStart: () => void;
}

export function RectifyIntro({ fromSetup, onStart }: RectifyIntroProps): ReactElement {
  const { t } = useTranslation(['rectify', 'onboarding']);
  return (
    <div data-testid="intro-step" className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-text-primary">
        {fromSetup ? t('onboarding:ai_step.title') : t('wizard.title')}
      </h1>
      {fromSetup && (
        <div className="mb-4 flex flex-col gap-6 border-b border-ui-border pb-8">
          <p className="text-text-secondary">{t('intro.noon_note')}</p>
          <SeeMyChart testId="intro-see-chart" />
        </div>
      )}
      <h2 className="text-xl font-semibold text-text-primary">{t('intro.heading')}</h2>
      <p className="text-sm text-text-secondary">{t('intro.body')}</p>
      <p className="rounded-md border border-ui-border bg-background-secondary/40 p-4 text-xs text-text-muted">
        {t('intro.honesty')}
      </p>
      <button
        type="button"
        data-testid="intro-start-btn"
        onClick={onStart}
        className={buttonVariants({ variant: fromSetup ? 'outline' : 'primary', className: 'w-fit' })}
      >
        {t('intro.start')}
      </button>
    </div>
  );
}
