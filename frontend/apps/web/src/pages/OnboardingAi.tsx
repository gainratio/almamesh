/**
 * OnboardingAiPage — `/onboarding/ai`, the step after the chart is saved.
 *
 * Shown only when no AI is set up. The chart is what the person came for, so
 * "See my chart" is the main button and "Connect AI" a smaller second choice,
 * next to what it sends and what it may cost. "Connect AI" opens the shared AI
 * setup panel (the same one Settings renders), and a successful connection lands
 * on the dashboard. With AI already set up the step is skipped; with no chart
 * there is nothing to talk about yet, so it goes back to onboarding.
 *
 * `AI_SETUP_REQUIRED_IN_ONBOARDING` removes "See my chart" (the one-line switch
 * to make the step mandatory).
 */

import type { ReactElement } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '../components/ui';
import { Logo } from '../components/ui/Logo';
import { SeeMyChart } from '../components/shared/SeeMyChart';
import { ConnectAiButton, type ConnectAiButtonProps } from '../components/features/ai/AiSetupDialog';
import { useLlmStatus } from '../hooks/useLlmStatus';
import { useOnboardingStatus } from '../hooks/useOnboardingStatus';
import { AI_SETUP_REQUIRED_IN_ONBOARDING } from '../lib/onboardingAiStep';

export interface OnboardingAiPageProps {
  /** Hide "See my chart". Defaults to the app-wide flag. */
  required?: boolean;
  /** The setup panel's network seams (tests only). */
  panel?: ConnectAiButtonProps['panel'];
}

export function OnboardingAiPage({
  required = AI_SETUP_REQUIRED_IN_ONBOARDING,
  panel,
}: OnboardingAiPageProps): ReactElement {
  const { t } = useTranslation('onboarding');
  const navigate = useNavigate();
  const { hasChart } = useOnboardingStatus();
  const aiConfigured = useLlmStatus().configured;

  if (!hasChart) return <Navigate to="/onboarding" replace />;
  if (aiConfigured) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-[calc(100dvh-var(--app-chrome-block))] flex flex-col bg-background-primary relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(600px,130vw)] h-[min(600px,130vw)] bg-accent-purple/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(400px,90vw)] h-[min(400px,90vw)] bg-accent-gold/8 rounded-full blur-[100px]" />
      </div>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-10 relative z-10">
        <section className="w-full max-w-md text-center" aria-labelledby="onboarding-ai-title" data-testid="onboarding-ai-step">
          <Logo size="hero" className="justify-center mb-6 sm:mb-8" />
          <h1 id="onboarding-ai-title" className="font-display text-2xl sm:text-3xl text-text-primary">
            {t('ai_step.title')}
          </h1>
          <div className="mt-6">{!required && <SeeMyChart testId="onboarding-ai-not-now" />}</div>

          <div className="mt-8 border-t border-ui-border pt-6">
            <p className="text-sm leading-relaxed text-text-secondary" data-testid="onboarding-ai-body">
              {t('ai_step.body')}
            </p>
            <ConnectAiButton
              label={t('ai_step.connect')}
              testId="onboarding-ai-connect"
              className={buttonVariants({ variant: 'outline', className: 'mt-4' })}
              autoFocus={required}
              panel={panel}
              onConnected={() => navigate('/dashboard')}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

export default OnboardingAiPage;
