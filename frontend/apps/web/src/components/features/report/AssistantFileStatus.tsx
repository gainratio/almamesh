/** How it went with the file for an AI assistant: what to wait for, where the file is, what is missing from it. */
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { AssistantPdfStatus } from '../../../hooks/useAssistantPdfExport';

export function AssistantFileStatus({ status }: { readonly status: AssistantPdfStatus }): ReactElement {
  const { t } = useTranslation('report');
  return (
    <>
      {/* On the page even when it is empty: a screen reader announces only what changes inside it. */}
      <div role="status" className="space-y-2 break-words text-text-primary" data-testid="assistant-file-status">
        {status.kind === 'working' && <p>{t('assistant_file.wait')}</p>}
        {status.kind === 'saved' && (
          <>
            <p>{t('assistant_file.saved', { file: status.fileName })}</p>
            {status.isOutdated && <p>{t('assistant_file.stale', { date: status.asOfDay })}</p>}
            {!status.hasSkyFacts && <p>{t('assistant_file.missing_sky')}</p>}
          </>
        )}
      </div>
      {status.kind === 'failed' && (
        <p role="alert" className="text-status-error">
          {t('assistant_file.error')}
        </p>
      )}
    </>
  );
}
