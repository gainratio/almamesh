/**
 * The control for the "PDF for an AI assistant": a button, and a dialog that says
 * what the file is and what it can reveal before anything is saved. One component
 * serves every page, so the wording and the private default cannot differ.
 */
import { useState, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useAssistantPdfExport } from '../../../hooks/useAssistantPdfExport';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';

export interface AssistantFileExportProps {
  /** Style of the button that opens the dialog; each page has its own toolbar look. */
  readonly className?: string;
  readonly icon?: ReactNode;
}

export function AssistantFileExport({ className, icon }: AssistantFileExportProps): ReactElement {
  const { t } = useTranslation('report');
  const { exportAssistantPdf, status, canExport } = useAssistantPdfExport();
  const [open, setOpen] = useState(false);
  const [includeDetails, setIncludeDetails] = useState(false);
  const isWorking = status === 'working';

  // The tick never outlives the dialog: each file starts without birth details.
  const close = (): void => {
    setOpen(false);
    setIncludeDetails(false);
  };
  const download = async (): Promise<void> => {
    if (await exportAssistantPdf(includeDetails)) close();
  };

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={!canExport}
        aria-haspopup="dialog"
        data-testid="assistant-file-button"
        onClick={() => setOpen(true)}
      >
        {icon}
        {t('assistant_file.button')}
      </button>
      <Dialog open={open} onClose={close} title={t('assistant_file.button')}>
        <div className="space-y-4 text-sm text-text-secondary" data-testid="assistant-file-dialog">
          <p className="text-base text-text-primary">{t('assistant_file.hint')}</p>
          <label className="flex cursor-pointer items-start gap-3 text-text-primary">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-accent-gold"
              checked={includeDetails}
              disabled={isWorking}
              onChange={(event) => setIncludeDetails(event.target.checked)}
            />
            {t('assistant_file.include_details')}
          </label>
          <p>{t('assistant_file.privacy')}</p>
          {status === 'failed' && (
            <p role="alert" className="text-status-error">
              {t('assistant_file.error')}
            </p>
          )}
          <Button onClick={() => void download()} disabled={isWorking} data-testid="assistant-file-download">
            {t(isWorking ? 'assistant_file.preparing' : 'assistant_file.download')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
