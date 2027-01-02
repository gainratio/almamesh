import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { usePortablePersistence } from '../hooks/usePortablePersistence';
import { Button } from './ui/Button';

/**
 * Storage is allowed, but the saved data could not be opened. Nobody's chart is
 * known then, so the home page greets even its owner as a new visitor. Say what
 * happened above it, and offer another try.
 */
export function DatabaseUnavailableNotice(): ReactElement | null {
  const { t } = useTranslation();
  if (usePortablePersistence() !== 'unavailable') return null;
  return (
    <div
      role="alert"
      data-testid="database-unavailable-notice"
      className="m-4 rounded-lg border border-ui-border bg-background-secondary px-4 py-3 text-sm text-text-secondary"
    >
      <strong className="block text-text-primary">{t('storage_unavailable.title')}</strong>
      <p>{t('storage_unavailable.fix')}</p>
      <Button variant="secondary" size="sm" className="mt-2" onClick={() => window.location.reload()}>
        {t('error_boundary.refresh')}
      </Button>
    </div>
  );
}
